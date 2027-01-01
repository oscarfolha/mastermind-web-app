/** Estado de uma sala e o que cada jogador lhe pode fazer. */
import { randomInt } from 'node:crypto';
import {
  CODE_LENGTH, MAX_GUESSES, emptyDraft, isValidCode, isValidDraft, randomCode, sameDraft, score,
  type Color, type Draft, type Guess, type Mode,
} from '../shared/game.js';
import {
  TURN_SECONDS, type Action, type ErrorCode, type Game, type Options, type Phase, type Result, type RoomView, type RoundView,
  type TurnSeconds,
} from '../shared/protocol.js';

export const MAX_PLAYERS = 8;
export const MAX_NAME = 16;
/** Sem notícias durante este tempo, o jogador está ausente. */
export const AWAY_MS = 30_000;
/** Folga para uma jogada enviada no último segundo ainda chegar a tempo. */
export const GRACE_MS = 1000;

export interface Player {
  id: string;
  token: string;
  name: string;
  wins: number;
  lastSeen: number;
}

export interface Round extends RoundView {
  /** Quem já escondeu a chave nesta ronda. */
  setters: string[];
}

/** Rondas guardadas para mostrar; os pontos de todas ficam em `wins`. */
export const MAX_ROUNDS = 20;

export interface Board {
  guesses: Guess[];
  draft: Draft;
  confirms: string[];
  deadline: number | null;
}

export interface Room {
  code: string;
  rev: number;
  game: Game;
  day: string | null;
  mode: Mode;
  turnSeconds: TurnSeconds;
  phase: Phase;
  round: number;
  players: Player[];
  setterId: string | null;
  /** Quem escolheu por último, para a vez continuar certa mesmo com corridas pelo meio. */
  lastSetterId: string | null;
  secret: Color[] | null;
  /** Na corrida há um tabuleiro por jogador; nos outros jogos, um só para todos. */
  boards: Record<string, Board>;
  result: Result | null;
  /** Quem ganhou este jogo. Os pontos dependem da ronda. */
  winners: string[];
  rounds: Round[];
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

export const createRoom = (code: string, game: Game = 'chave'): Room => ({
  code, rev: 1, game, day: null, mode: 'pares', turnSeconds: 0, phase: 'espera', round: 0, players: [],
  setterId: null, lastSetterId: null, secret: null, boards: {}, result: null, winners: [], rounds: [],
});

const isForOne = (room: Room) => room.game === 'solo' || room.game === 'diario';

// ---------- Tabuleiros

const SHARED = 'todos';
const keyOf = (room: Room, playerId: string) => (room.game === 'corrida' ? playerId : SHARED);
const keysOf = (room: Room) => (room.game === 'corrida' ? room.players.map((p) => p.id) : [SHARED]);
const deadlineFrom = (room: Room, now: number) => (room.turnSeconds ? now + room.turnSeconds * 1000 : null);

const boardAt = (room: Room, key: string): Board =>
  (room.boards[key] ??= { guesses: [], draft: emptyDraft(), confirms: [], deadline: null });
const isFull = (board: Board) => board.guesses.length >= MAX_GUESSES;

/** Quem joga neste tabuleiro. */
const guessersOf = (room: Room, key: string) =>
  room.players.filter((p) => p.id !== room.setterId && keyOf(room, p.id) === key);

function beginGuessing(room: Room, secret: Color[], now: number): void {
  Object.assign(room, { phase: 'adivinhar', secret, boards: {}, result: null, winners: [] } satisfies Partial<Room>);
  for (const key of keysOf(room)) boardAt(room, key).deadline = deadlineFrom(room, now);
}

function beginChoosing(room: Room, setterId: string | null): void {
  Object.assign(room, {
    phase: 'escolher', setterId, lastSetterId: setterId, secret: null, boards: {}, result: null, winners: [],
  } satisfies Partial<Room>);
}

function finish(room: Room, result: Result, winners: Player[]): void {
  room.phase = 'fim';
  room.result = result;
  room.winners = winners.map((p) => p.id);
  if (isForOne(room)) winners.forEach((p) => p.wins++);
  else closeGame(room);
}

/** Não descobrir vale mais uma do que o máximo. */
const totalTries = (tries: (number | null)[]) => tries.reduce<number>((sum, n) => sum + (n ?? MAX_GUESSES + 1), 0);

/** Regista as tentativas deste jogo e, se a ronda ficou completa, dá o ponto a quem gastou menos. */
function closeGame(room: Room): void {
  const triesOf = (p: Player) => (room.winners.includes(p.id) ? boardAt(room, keyOf(room, p.id)).guesses.length : null);
  let round = room.game === 'corrida' ? undefined : room.rounds.find((r) => !r.winners);
  if (!round) {
    round = {
      number: (room.rounds.at(-1)?.number ?? 0) + 1, winners: null, setters: [],
      scores: room.players.map((p) => ({ id: p.id, name: p.name, tries: [] })),
    };
    room.rounds = [...room.rounds, round].slice(-MAX_ROUNDS);
  }
  const { scores, setters } = round;
  const isPlaying = (id: string) => scores.some((s) => s.id === id);

  if (room.game === 'corrida') {
    for (const p of room.players) scores.find((s) => s.id === p.id)!.tries.push(triesOf(p));
    round.winners = room.winners;
  } else {
    // A chave de quem entrou a meio da ronda, ou uma segunda da mesma pessoa, daria jogos a mais a alguém.
    if (!room.setterId || !isPlaying(room.setterId) || setters.includes(room.setterId)) return;
    setters.push(room.setterId);
    for (const p of guessersOf(room, SHARED)) scores.find((s) => s.id === p.id)?.tries.push(triesOf(p));
    if (setters.length < scores.length) return;
    const best = Math.min(...scores.map((s) => totalTries(s.tries)));
    const winners = scores.filter((s) => totalTries(s.tries) === best).map((s) => s.id);
    round.winners = winners.length === scores.length ? [] : winners;
  }
  for (const p of room.players) if (round.winners.includes(p.id)) p.wins++;
}

/**
 * Faz andar o que já pode andar: jogadas com todos de acordo e tempos esgotados.
 * Ninguém está a contar o tempo no servidor; é o primeiro pedido a chegar depois do prazo que o aplica.
 */
export function settle(room: Room, now: number): void {
  for (const key of keysOf(room)) {
    if (room.phase !== 'adivinhar' || !room.secret) return;
    const board = boardAt(room, key);
    if (isFull(board)) continue;
    const guessers = guessersOf(room, key);
    const { draft, confirms, deadline } = board;
    const complete = isValidCode(draft, room.mode);
    const agreed = complete && confirms.length > 0 && guessers.every((p) => confirms.includes(p.id) || !isOnline(p, now));
    const expired = deadline !== null && now > deadline + GRACE_MS;
    if (!agreed && !expired) continue;

    const guess: Guess = complete
      ? { code: draft, ...score(room.secret, draft) }
      : { code: draft, colors: 0, positions: 0, missed: true };
    board.guesses.push(guess);
    Object.assign(board, { draft: emptyDraft(), confirms: [], deadline: deadlineFrom(room, now) } satisfies Partial<Board>);
    room.rev++;
    if (guess.positions === CODE_LENGTH) return finish(room, 'acertaram', guessers);
  }
  if (room.phase !== 'adivinhar') return;
  // Numa corrida, quem já esgotou as tentativas não fica preso à espera de um ausente.
  const isDone = (key: string) =>
    isFull(boardAt(room, key)) || (room.game === 'corrida' && guessersOf(room, key).every((p) => !isOnline(p, now)));
  if (keysOf(room).every(isDone)) {
    finish(room, 'resistiu', room.players.filter((p) => p.id === room.setterId));
    room.rev++;
  }
}

// ---------- Entrar e sair

/** Entra na sala, ou recupera o lugar de quem tem o mesmo nome e está ausente. */
export function joinRoom(room: Room, name: string, ids: { id: string; token: string }, now: number): void {
  const existing = room.players.find((p) => p.name.toLowerCase() === name.toLowerCase());
  if (isForOne(room)) requireThat(room.players.length === 0, 'roomFull');
  if (existing) {
    requireThat(!isOnline(existing, now), 'nameTaken');
    existing.token = ids.token;
    existing.lastSeen = now;
  } else {
    requireThat(room.players.length < MAX_PLAYERS, 'roomFull');
    room.players.push({ ...ids, name, wins: 0, lastSeen: now });
    if (room.game === 'corrida' && room.phase === 'adivinhar') boardAt(room, ids.id).deadline = deadlineFrom(room, now);
  }
  room.rev++;
}

/** Quem escolhe a seguir, pela ordem de entrada. */
function nextSetter(room: Room): string | null {
  const i = room.players.findIndex((p) => p.id === room.lastSetterId);
  return room.players[(i + 1) % room.players.length]?.id ?? null;
}

function leave(room: Room, player: Player): void {
  const successor = nextSetter(room);
  const wasChoosing = room.setterId === player.id && room.phase !== 'fim';
  room.players = room.players.filter((p) => p !== player);
  delete room.boards[player.id];
  // Sem um dos jogadores, a ronda a meio já não se consegue acabar.
  room.rounds = room.rounds.filter((r) => r.winners || !r.scores.some((s) => s.id === player.id));
  for (const board of Object.values(room.boards)) board.confirms = board.confirms.filter((id) => id !== player.id);

  if (room.players.length < 2) {
    beginChoosing(room, null);
    room.phase = 'espera';
    room.round = 0;
  } else if (wasChoosing) {
    beginChoosing(room, successor);
  } else if (room.lastSetterId === player.id) {
    // Recua um lugar, para que a vez continue a calhar a quem calhava.
    const i = room.players.findIndex((p) => p.id === successor);
    room.lastSetterId = room.players.at(i - 1)!.id;
  }
}

// ---------- Ações

function setOptions(room: Room, options: Partial<Options> | undefined): void {
  const { game = room.game, mode = room.mode, turnSeconds = room.turnSeconds } = options ?? {};
  requireThat(mode === 'pares' || mode === 'unicas', 'badRequest');
  requireThat(TURN_SECONDS.includes(turnSeconds), 'badRequest');
  requireThat(game === room.game || (!isForOne(room) && (game === 'chave' || game === 'corrida')), 'badRequest');
  Object.assign(room, { game, mode, turnSeconds });
}

export function applyAction(room: Room, player: Player, action: Action, now: number): void {
  const isSetter = room.setterId === player.id;
  const isBetweenGames = (room.phase === 'espera' || room.phase === 'fim') && room.game !== 'diario';
  const board = boardAt(room, keyOf(room, player.id));
  const canGuess = room.phase === 'adivinhar' && !isSetter && !isFull(board);
  switch (action.type) {
    case 'sync':
      return;
    case 'options':
      requireThat(room.players[0] === player, 'hostOnly');
      requireThat(isBetweenGames, 'betweenGames');
      if (room.phase === 'fim') {
        // O tabuleiro que está à vista pertence ao jogo anterior: mudar de jogo volta à sala de espera.
        const previous = room.game;
        setOptions(room, action.options);
        if (room.game !== previous) Object.assign(room, { phase: 'espera', setterId: null, secret: null, boards: {} });
      } else {
        setOptions(room, action.options);
      }
      break;
    case 'start':
      // Dois toques quase ao mesmo tempo não podem saltar a vez a ninguém.
      if (!isBetweenGames) return;
      requireThat(isForOne(room) || room.players.length >= 2, 'needPlayers');
      if (room.game === 'chave') {
        beginChoosing(room, nextSetter(room));
      } else {
        room.setterId = null;
        beginGuessing(room, randomCode(room.mode, randomInt), now);
      }
      room.round++;
      break;
    case 'secret':
      requireThat(room.phase === 'escolher' && isSetter, 'notYourTurn');
      requireThat(isValidCode(action.code, room.mode), 'breaksRules');
      beginGuessing(room, action.code, now);
      break;
    case 'draft':
      requireThat(canGuess, 'notYourTurn');
      requireThat(isValidDraft(action.draft, room.mode), 'breaksRules');
      if (sameDraft(board.draft, action.draft)) return;
      board.draft = action.draft;
      board.confirms = [];
      break;
    case 'confirm':
      requireThat(canGuess, 'notYourTurn');
      requireThat(isValidCode(action.code, room.mode), 'breaksRules');
      requireThat(sameDraft(board.draft, action.code), 'draftChanged');
      if (!board.confirms.includes(player.id)) board.confirms.push(player.id);
      break;
    case 'leave':
      leave(room, player);
      break;
    default:
      throw new GameError('badRequest');
  }
  room.rev++;
}

/** Começa logo a jogar o desafio do dia: não há nada para escolher. */
export function beginDaily(room: Room, day: string, secret: Color[], now: number): void {
  room.day = day;
  room.round = 1;
  beginGuessing(room, secret, now);
}

/** A sala vista por um jogador: sem tokens, sem a chave para quem adivinha e sem as cores dos rivais. */
export function viewFor(room: Room, player: Player, now: number): RoomView {
  const seesSecret = room.phase === 'fim' || room.setterId === player.id;
  const board = boardAt(room, keyOf(room, player.id));
  const isTiming = room.phase === 'adivinhar' && board.deadline !== null && !isFull(board);
  return {
    code: room.code, rev: room.rev, game: room.game, day: room.day, you: player.id, hostId: room.players[0]!.id,
    mode: room.mode, turnSeconds: room.turnSeconds, phase: room.phase, round: room.round,
    players: room.players.map((p) => ({ id: p.id, name: p.name, wins: p.wins, online: isOnline(p, now) })),
    setterId: room.setterId, nextSetterId: nextSetter(room),
    secret: seesSecret ? room.secret : null,
    guesses: board.guesses, draft: board.draft, confirms: board.confirms,
    timeLeft: isTiming ? Math.max(0, board.deadline! - now) : null,
    rivals: room.game === 'corrida'
      ? room.players.filter((p) => p !== player).map((p) => ({
          id: p.id,
          clues: boardAt(room, p.id).guesses.map(({ colors, positions, missed }) => ({ colors, positions, missed })),
        }))
      : [],
    result: room.result, winners: room.winners,
    rounds: room.rounds.map(({ number, scores, winners }) => ({ number, scores, winners })),
  };
}
