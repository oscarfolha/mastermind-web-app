/** Um pedido entra, uma resposta sai. Igual na Vercel, no Vite e nos testes. */
import { randomInt, randomUUID } from 'node:crypto';
import { dayOf } from '../shared/daily.js';
import { randomCode, type Color } from '../shared/game.js';
import type { Action, ApiError, ApiOk, Game } from '../shared/protocol.js';
import {
  GameError, applyAction, beginDaily, cleanName, createRoom, joinRoom, settle, startClock, viewFor, type Player, type Room,
} from './rooms.js';
import { forgetProfile, historyOf, optionalProfile, readProfile, saveHistory, snapshot } from './profiles.js';
import type { Store } from './store.js';

/** A presença só se regrava de vez em quando, para poupar o plano gratuito do Redis. */
const PRESENCE_MS = 10_000;
const MAX_ATTEMPTS = 8;

const keyOf = (code: string) => `sala:${code}`;
const newIds = () => ({ id: randomUUID().slice(0, 8), token: randomUUID() });

function roomCode(value: unknown): string {
  if (typeof value !== 'string' || !/^\d{6}$/.test(value)) throw new GameError('badRoomCode');
  return value;
}

/** Lê, altera e grava. Se outro pedido gravou entretanto, volta a tentar. */
async function update<T>(store: Store, code: string, change: (room: Room) => { save: boolean; value: T }): Promise<T> {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const raw = await store.get(keyOf(code));
    if (!raw) throw new GameError('roomNotFound', 404, true);
    // Os valores por omissão cobrem salas gravadas por uma versão anterior da app.
    const room: Room = { ...createRoom(code), ...(JSON.parse(raw) as Partial<Room>) };
    const { save, value } = change(room);
    // Sala sem ninguém: apaga-se tudo, incluindo o ranking.
    const next = room.players.length > 0 ? JSON.stringify(room) : null;
    if (!save || (await store.replace(keyOf(code), raw, next))) return value;
  }
  throw new GameError('busy', 503);
}

const seat = (room: Room, player: Player, now: number): ApiOk => ({ room: viewFor(room, player, now), token: player.token });

/** A chave de hoje. O primeiro a jogar sorteia-a; não sai da data, para ninguém a poder calcular. */
async function dailySecret(store: Store, day: string): Promise<Color[]> {
  const key = `diario:${day}`;
  const fresh = JSON.stringify(randomCode('pares', randomInt));
  const secret = (await store.get(key)) ?? ((await store.replace(key, null, fresh)) ? fresh : await store.get(key));
  if (!secret) throw new GameError('busy', 503);
  return JSON.parse(secret) as Color[];
}

async function create(store: Store, name: string, now: number, game: Game = 'chave', profile?: string): Promise<ApiOk> {
  const day = dayOf(now);
  const secret = game === 'diario' ? await dailySecret(store, day) : null;
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const room = createRoom(String(randomInt(1_000_000)).padStart(6, '0'), game);
    joinRoom(room, name, { ...newIds(), profile }, now);
    if (secret) beginDaily(room, day, secret, now);
    if (await store.replace(keyOf(room.code), null, JSON.stringify(room))) return seat(room, room.players[0]!, now);
  }
  throw new GameError('busy', 503);
}

async function act(store: Store, code: string, token: unknown, action: Action, now: number): Promise<ApiOk> {
  const { response, history } = await update(store, code, (room) => {
    const player = room.players.find((p) => p.token === token);
    if (!player) throw new GameError('notInRoom', 403, true);

    const before = room.rev;
    const finished = snapshot(room);
    const stale = now - player.lastSeen > PRESENCE_MS;
    if (stale) player.lastSeen = now;
    // Antes, para um prazo já passado contar; depois, para a ação poder fechar a jogada.
    settle(room, now);
    const sawBoard = startClock(room, player, now);
    applyAction(room, player, action, now);
    settle(room, now);
    const seesBoard = action.type !== 'leave' && startClock(room, player, now);
    return {
      save: stale || sawBoard || seesBoard || room.rev !== before,
      value: {
        response: { room: action.type === 'leave' ? null : viewFor(room, player, now) },
        history: historyOf(room, finished),
      },
    };
  });
  // Só depois de a sala ficar gravada: se o pedido se repetiu, a ronda conta uma vez.
  if (history.length > 0) await saveHistory(store, history);
  return response;
}

export async function handle(
  store: Store | null, body: unknown, now = Date.now(),
): Promise<{ status: number; body: ApiOk | ApiError }> {
  try {
    if (!store) throw new GameError('noDatabase', 503);
    if (typeof body !== 'object' || body === null) throw new GameError('badRequest');
    const request = body as Record<string, unknown>;

    if (request.type === 'create') return { status: 200, body: await create(store, cleanName(request.name), now, 'chave', optionalProfile(request.key)) };
    if (request.type === 'solo') return { status: 200, body: await create(store, 'Solo', now, 'solo') };
    if (request.type === 'daily') return { status: 200, body: await create(store, 'Solo', now, 'diario', optionalProfile(request.key)) };
    if (request.type === 'profile') return { status: 200, body: { room: null, profile: await readProfile(store, request.key) } };
    if (request.type === 'forget') {
      await forgetProfile(store, request.key);
      return { status: 200, body: { room: null, profile: null } };
    }
    if (request.type === 'join') {
      const name = cleanName(request.name);
      const ids = { ...newIds(), profile: optionalProfile(request.key) };
      const joined = await update(store, roomCode(request.code), (room) => {
        joinRoom(room, name, ids, now);
        return { save: true, value: seat(room, room.players.find((p) => p.token === ids.token)!, now) };
      });
      return { status: 200, body: joined };
    }
    return { status: 200, body: await act(store, roomCode(request.room), request.token, body as Action, now) };
  } catch (error) {
    if (error instanceof GameError) {
      return { status: error.status, body: { error: error.code, ...(error.gone && { gone: true }) } };
    }
    console.error(error);
    return { status: 500, body: { error: 'unknown' } };
  }
}
