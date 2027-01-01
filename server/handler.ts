/** Um pedido entra, uma resposta sai. Igual na Vercel, no Vite e nos testes. */
import { randomInt, randomUUID } from 'node:crypto';
import type { Action, ApiError, ApiOk } from '../shared/protocol.js';
import {
  GameError, applyAction, cleanName, commitIfAgreed, createRoom, joinRoom, viewFor, type Player, type Room,
} from './rooms.js';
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
    const room = JSON.parse(raw) as Room;
    const { save, value } = change(room);
    // Sala sem ninguém: apaga-se tudo, incluindo o ranking.
    const next = room.players.length > 0 ? JSON.stringify(room) : null;
    if (!save || (await store.replace(keyOf(code), raw, next))) return value;
  }
  throw new GameError('busy', 503);
}

const seat = (room: Room, player: Player, now: number): ApiOk => ({ room: viewFor(room, player, now), token: player.token });

async function create(store: Store, name: string, now: number, solo = false): Promise<ApiOk> {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const room = createRoom(String(randomInt(1_000_000)).padStart(6, '0'), solo);
    joinRoom(room, name, newIds(), now);
    if (await store.replace(keyOf(room.code), null, JSON.stringify(room))) return seat(room, room.players[0]!, now);
  }
  throw new GameError('busy', 503);
}

function act(store: Store, code: string, token: unknown, action: Action, now: number): Promise<ApiOk> {
  return update<ApiOk>(store, code, (room) => {
    const player = room.players.find((p) => p.token === token);
    if (!player) throw new GameError('notInRoom', 403, true);

    const before = room.rev;
    const stale = now - player.lastSeen > PRESENCE_MS;
    if (stale) player.lastSeen = now;
    applyAction(room, player, action, now);
    // Alguém pode ter-se ausentado depois de os outros confirmarem.
    commitIfAgreed(room, now);
    return {
      save: stale || room.rev !== before,
      value: { room: action.type === 'leave' ? null : viewFor(room, player, now) },
    };
  });
}

export async function handle(
  store: Store | null, body: unknown, now = Date.now(),
): Promise<{ status: number; body: ApiOk | ApiError }> {
  try {
    if (!store) throw new GameError('noDatabase', 503);
    if (typeof body !== 'object' || body === null) throw new GameError('badRequest');
    const request = body as Record<string, unknown>;

    if (request.type === 'create') return { status: 200, body: await create(store, cleanName(request.name), now) };
    if (request.type === 'solo') return { status: 200, body: await create(store, 'Solo', now, true) };
    if (request.type === 'join') {
      const name = cleanName(request.name);
      const ids = newIds();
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
