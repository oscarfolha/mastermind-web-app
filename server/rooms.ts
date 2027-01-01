/** Estado de uma sala e o que cada jogador lhe pode fazer. */
import { randomInt } from 'node:crypto';
import {
  CODE_LENGTH, MAX_GUESSES, emptyDraft, isValidCode, isValidDraft, randomCode, sameDraft, score,
  type Color, type Draft, type Guess, type Mode,
} from '../shared/game.js';
import type { Action, ErrorCode, Phase, Result, RoomView } from '../shared/protocol.js';

export const MAX_PLAYERS = 8;
export const MAX_NAME = 16;
/** Sem notícias durante este tempo, o jogador está ausente. */
export const AWAY_MS = 30_000;

export interface Player {
  id: string;
  token: string;
  name: string;
  wins: number;
  lastSeen: number;
}

export interface Room {
  code: string;
  solo?: boolean;
  rev: number;
  mode: Mode;
  phase: Phase;
  round: number;
  players: Player[];
  setterId: string | null;
  secret: Color[] | null;
  guesses: Guess[];
  draft: Draft;
  confirms: string[];
  result: Result | null;
}

export class GameError extends Error {
  constructor(readonly code: ErrorCode, readonly status = 400, readonly gone = false) {
    super(code);
  }
}

const requireThat: (ok: unknown, code: ErrorCode) => asserts ok = (ok, code) => {
  if (!ok) throw new GameError(code);
};

export const isOnline = (p: Player, now: number) => now - p.lastSeen < AWAY_MS;

export function cleanName(value: unknown): string {
  const name = typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';
  requireThat(name, 'nameRequired');
  requireThat(name.length <= MAX_NAME, 'nameTooLong');
  return name;
}

export const createRoom = (code: string, solo = false): Room => ({
  code, solo, rev: 1, mode: 'pares', phase: 'espera', round: 0, players: [], setterId: null,
  secret: null, guesses: [], draft: emptyDraft(), confirms: [], result: null,
});

/** Entra na sala, ou recupera o lugar de quem tem o mesmo nome e está ausente. */
export function joinRoom(room: Room, name: string, ids: { id: string; token: string }, now: number): void {
  const existing = room.players.find((p) => p.name.toLowerCase() === name.toLowerCase());
  if (existing) {
    requireThat(!isOnline(existing, now), 'nameTaken');
    existing.token = ids.token;
    existing.lastSeen = now;
  } else {
    requireThat(room.players.length < (room.solo ? 1 : MAX_PLAYERS), 'roomFull');
    room.players.push({ ...ids, name, wins: 0, lastSeen: now });
  }
  room.rev++;
}

/** Quem escolhe a seguir, pela ordem de entrada. */
function nextSetter(room: Room): string | null {
  const i = room.players.findIndex((p) => p.id === room.setterId);
  return room.players[(i + 1) % room.players.length]?.id ?? null;
}

function beginRound(room: Room, setterId: string | null): void {
  Object.assign(room, {
    phase: 'escolher', setterId, secret: null, guesses: [], draft: emptyDraft(), confirms: [], result: null,
  } satisfies Partial<Room>);
}

/** Envia a jogada se todos os presentes que adivinham já confirmaram. */
export function commitIfAgreed(room: Room, now: number): boolean {
  if (room.phase !== 'adivinhar' || !room.secret || room.confirms.length === 0) return false;
  if (!isValidCode(room.draft, room.mode)) return false;
  const guessers = room.players.filter((p) => p.id !== room.setterId);
  if (!guessers.every((p) => room.confirms.includes(p.id) || !isOnline(p, now))) return false;

  const guess: Guess = { code: room.draft, ...score(room.secret, room.draft) };
  room.guesses.push(guess);
  room.draft = emptyDraft();
  room.confirms = [];
  if (guess.positions === CODE_LENGTH) {
    room.result = 'acertaram';
    guessers.forEach((p) => p.wins++);
  } else if (room.guesses.length >= MAX_GUESSES) {
    room.result = 'resistiu';
    room.players.filter((p) => p.id === room.setterId).forEach((p) => p.wins++);
  }
  if (room.result) room.phase = 'fim';
  room.rev++;
  return true;
}

function leave(room: Room, player: Player): void {
  const successor = nextSetter(room);
  const wasSetter = room.setterId === player.id;
  room.players = room.players.filter((p) => p !== player);
  room.confirms = room.confirms.filter((id) => id !== player.id);
  if (room.players.length < 2) {
    beginRound(room, null);
    room.phase = 'espera';
    room.round = 0;
  } else if (wasSetter) {
    if (room.phase === 'fim') {
      // Recua um lugar, para que o próximo jogo continue a calhar a quem calhava.
      const i = room.players.findIndex((p) => p.id === successor);
      room.setterId = room.players.at(i - 1)!.id;
    } else {
      beginRound(room, successor);
    }
  }
}

export function applyAction(room: Room, player: Player, action: Action, now: number): void {
  const isSetter = room.setterId === player.id;
  switch (action.type) {
    case 'sync':
      return;
    case 'mode':
      requireThat(room.players[0] === player, 'hostOnly');
      requireThat(room.phase === 'espera' || room.phase === 'fim', 'betweenGames');
      requireThat(action.mode === 'pares' || action.mode === 'unicas', 'badRequest');
      room.mode = action.mode;
      break;
    case 'start':
      // Dois toques quase ao mesmo tempo não podem saltar a vez a ninguém.
      if (room.phase !== 'espera' && room.phase !== 'fim') return;
      requireThat(room.solo || room.players.length >= 2, 'needPlayers');
      beginRound(room, room.solo ? null : nextSetter(room));
      if (room.solo) {
        room.secret = randomCode(room.mode, randomInt);
        room.phase = 'adivinhar';
      }
      room.round++;
      break;
    case 'secret':
      requireThat(room.phase === 'escolher' && isSetter, 'notYourTurn');
      requireThat(isValidCode(action.code, room.mode), 'breaksRules');
      room.secret = action.code;
      room.phase = 'adivinhar';
      break;
    case 'draft':
      requireThat(room.phase === 'adivinhar' && !isSetter, 'notYourTurn');
      requireThat(isValidDraft(action.draft, room.mode), 'breaksRules');
      if (sameDraft(room.draft, action.draft)) return;
      room.draft = action.draft;
      room.confirms = [];
      break;
    case 'confirm':
      requireThat(room.phase === 'adivinhar' && !isSetter, 'notYourTurn');
      requireThat(isValidCode(action.code, room.mode), 'breaksRules');
      requireThat(sameDraft(room.draft, action.code), 'draftChanged');
      if (!room.confirms.includes(player.id)) room.confirms.push(player.id);
      break;
    case 'leave':
      leave(room, player);
      break;
    default:
      throw new GameError('badRequest');
  }
  room.rev++;
  commitIfAgreed(room, now);
}

/** A sala vista por um jogador: sem tokens, e sem a chave para quem está a adivinhar. */
export function viewFor(room: Room, player: Player, now: number): RoomView {
  const seesSecret = room.phase === 'fim' || room.setterId === player.id;
  return {
    code: room.code, solo: !!room.solo, rev: room.rev, you: player.id, hostId: room.players[0]!.id, mode: room.mode,
    phase: room.phase, round: room.round,
    players: room.players.map((p) => ({ id: p.id, name: p.name, wins: p.wins, online: isOnline(p, now) })),
    setterId: room.setterId, nextSetterId: nextSetter(room),
    secret: seesSecret ? room.secret : null,
    guesses: room.guesses, draft: room.draft, confirms: room.confirms, result: room.result,
  };
}
