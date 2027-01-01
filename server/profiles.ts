/** O histórico de cada pessoa. Vive mais do que as salas e só quem tem o código pessoal o pode ver ou apagar. */
import { createHash } from 'node:crypto';
import { isSolved } from '../shared/game.js';
import { parseKey, type ProfileView, type RivalRecord } from '../shared/profile.js';
import { roundWinners } from '../shared/rounds.js';
import { GameError, type Player, type Room } from './rooms.js';
import type { Store } from './store.js';

/** Um ano sem jogar apaga o histórico. */
const PROFILE_TTL_SECONDS = 365 * 24 * 60 * 60;
const MAX_RIVALS = 50;
const MAX_DAYS = 400;
const MAX_ATTEMPTS = 8;

const empty = (): ProfileView => ({ rivals: [], days: {} });
const keyOf = (profileId: string) => `perfil:${profileId}`;

/** O que identifica alguém para os outros: não dá para voltar daqui ao código. */
export const profileId = (key: string) => createHash('sha256').update(key).digest('hex').slice(0, 20);

/** Sem código joga-se na mesma, só não fica histórico. */
export function optionalProfile(key: unknown): string | undefined {
  const parsed = parseKey(key);
  return parsed ? profileId(parsed) : undefined;
}
function requiredProfile(key: unknown): string {
  const id = optionalProfile(key);
  if (!id) throw new GameError('badKey');
  return id;
}

async function updateProfile(store: Store, id: string, change: (profile: ProfileView) => void): Promise<void> {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const raw = await store.get(keyOf(id));
    const profile: ProfileView = { ...empty(), ...(raw ? (JSON.parse(raw) as Partial<ProfileView>) : {}) };
    change(profile);
    if (await store.replace(keyOf(id), raw, JSON.stringify(profile), PROFILE_TTL_SECONDS)) return;
  }
  throw new GameError('busy', 503);
}

export async function readProfile(store: Store, key: unknown): Promise<ProfileView | null> {
  const raw = await store.get(keyOf(requiredProfile(key)));
  return raw ? { ...empty(), ...(JSON.parse(raw) as Partial<ProfileView>) } : null;
}

export async function forgetProfile(store: Store, key: unknown): Promise<void> {
  const id = requiredProfile(key);
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const raw = await store.get(keyOf(id));
    if (!raw || (await store.replace(keyOf(id), raw, null))) return;
  }
  throw new GameError('busy', 503);
}

/** O que já estava fechado antes de um pedido, para depois saber o que ele acabou. */
export interface Before {
  closed: Set<number>;
  champion: string | null;
  isOver: boolean;
}
export const snapshot = (room: Room): Before => ({
  closed: new Set(room.rounds.filter((r) => r.winners).map((r) => r.number)),
  champion: room.champion,
  isOver: room.phase === 'fim',
});

type Change = [profile: string, change: (profile: ProfileView) => void];

/** O que este pedido acrescenta ao histórico de cada um. */
export function historyOf(room: Room, before: Before): Change[] {
  if (room.game === 'diario') {
    const player = room.players[0];
    if (before.isOver || room.phase !== 'fim' || !player?.profile || !room.day) return [];
    const { guesses } = room.boards.todos!;
    const day = room.day;
    return [[player.profile, (p) => {
      // Vale o primeiro resultado do dia, mesmo que jogue noutro aparelho.
      if (!(day in p.days)) p.days[day] = isSolved(guesses) ? guesses.length : null;
      p.days = Object.fromEntries(Object.entries(p.days).sort().slice(-MAX_DAYS));
    }]];
  }

  const closed = room.rounds.filter((r) => r.winners && !before.closed.has(r.number));
  const champion = before.champion ? null : room.champion;
  if (closed.length === 0) return [];
  const known = room.players.filter((p): p is Player & { profile: string } => !!p.profile);

  return known.flatMap((me): Change[] => {
    const changes = known.filter((other) => other.profile !== me.profile).map((other) => {
      const add = { won: 0, lost: 0, tied: 0, titles: +(champion === me.id), lostTitles: +(champion === other.id) };
      for (const { scores, winners } of closed) {
        const pair = scores.filter((s) => s.id === me.id || s.id === other.id);
        if (pair.length < 2) continue;
        // Na corrida, entre dois que perderam não há resultado. Nos outros jogos compara-se um com o outro.
        const best = room.game === 'corrida' ? winners! : roundWinners(pair);
        if (best.includes(me.id)) add.won++;
        else if (best.includes(other.id)) add.lost++;
        else if (room.game !== 'corrida') add.tied++;
      }
      return { id: other.profile, name: other.name, add };
    }).filter(({ add }) => Object.values(add).some(Boolean));
    if (changes.length === 0) return [];
    return [[me.profile, (p) => {
      for (const { id, name, add } of changes) {
        const old = p.rivals.find((r) => r.id === id);
        const next: RivalRecord = {
          id, name,
          won: (old?.won ?? 0) + add.won, lost: (old?.lost ?? 0) + add.lost, tied: (old?.tied ?? 0) + add.tied,
          titles: (old?.titles ?? 0) + add.titles, lostTitles: (old?.lostTitles ?? 0) + add.lostTitles,
        };
        p.rivals = [next, ...p.rivals.filter((r) => r !== old)].slice(0, MAX_RIVALS);
      }
    }]];
  });
}

/** O jogo já está gravado: uma falha aqui não o pode estragar. */
export async function saveHistory(store: Store, changes: Change[]): Promise<void> {
  const results = await Promise.allSettled(changes.map(([id, change]) => updateProfile(store, id, change)));
  for (const r of results) if (r.status === 'rejected') console.error(r.reason);
}

