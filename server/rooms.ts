/** Estado de uma sala e o que cada jogador lhe pode fazer. */
import { randomInt } from 'node:crypto';
import {
  emptyDraft, isOver, isSolved, isValidCode, isValidDraft, randomCode, sameDraft, score,
  type Color, type Draft, type Guess, type Mode,
} from '../shared/game.js';
import {
  BEST_OF, REACTIONS, REACTION_PAUSE_MS, ROOM_GAMES, TURN_SECONDS, hasOwnBoards, pointsToWin,
  type Action, type BestOf, type ErrorCode, type Game, type Options, type Phase, type ReactionView, type Result, type RoomView, type RoundView,
  type Stats, type TurnSeconds,
} from '../shared/protocol.js';
import { roundWinners } from '../shared/rounds.js';

export const MAX_PLAYERS = 8;
export const MAX_NAME = 16;
/** Sem notícias durante este tempo, o jogador está ausente. */
export const AWAY_MS = 30_000;
/** Em "mesma" joga-se sem pressa: só se deixa de esperar por alguém ao fim deste tempo. */
export const GONE_MS = 2 * 60_000;
/** Uma reação mais antiga do que isto já não aparece a quem chega. */
const REACTION_MS = 10_000;
/** Folga para uma jogada enviada no último segundo ainda chegar a tempo. */
export const GRACE_MS = 1000;

export interface Player {
  id: string;
  token: string;
  name: string;
  wins: number;
  lastSeen: number;
  /** Falta a quem entrou com uma versão anterior. */
  stats?: Stats;
  /** Onde fica o histórico desta pessoa. */
  profile?: string;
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
  /** Quando o tabuleiro apareceu a quem joga: a espera pela rede não conta. */
  startedAt: number | null;
  /** Segundos gastos, quando acabou. */
  time: number | null;
}

export interface Room {
  code: string;
  rev: number;
  game: Game;
  day: string | null;
  mode: Mode;
  turnSeconds: TurnSeconds;
  bestOf: BestOf;
  /** O campeonato a que pertencem os pontos atuais. */
  seriesOf: BestOf;
  champion: string | null;
  playedMode: Mode;
  phase: Phase;
  round: number;
  players: Player[];
  setterId: string | null;
  /** Quem escolheu por último. */
  lastSetterId: string | null;
  secret: Color[] | null;
  /** Em "corrida" e "mesma" há um tabuleiro por jogador; nos outros jogos, um só para todos. */
  boards: Record<string, Board>;
  result: Result | null;
  /** Quem ganhou este jogo. Os pontos dependem da ronda. */
  winners: string[];
  rounds: Round[];
  reactions: (ReactionView & { at: number })[];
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
  code, rev: 1, game, day: null, mode: 'pares', turnSeconds: 0, bestOf: 0, seriesOf: 0, champion: null,
  playedMode: 'pares', phase: 'espera', round: 0, players: [],
  setterId: null, lastSetterId: null, secret: null, boards: {}, result: null, winners: [], rounds: [], reactions: [],
});

const isForOne = (room: Room) => room.game === 'solo' || room.game === 'diario';

// ---------- Tabuleiros

const SHARED = 'todos';
const keyOf = (room: Room, playerId: string) => (hasOwnBoards(room.game) ? playerId : SHARED);
const keysOf = (room: Room) => (hasOwnBoards(room.game) ? room.players.map((p) => p.id) : [SHARED]);
const deadlineFrom = (room: Room, now: number) => (room.turnSeconds ? now + room.turnSeconds * 1000 : null);

const boardAt = (room: Room, key: string): Board =>
  (room.boards[key] ??= { guesses: [], draft: emptyDraft(), confirms: [], deadline: null, startedAt: null, time: null });

/** Quem joga neste tabuleiro. */
const guessersOf = (room: Room, key: string) =>
  room.players.filter((p) => p.id !== room.setterId && keyOf(room, p.id) === key);

function beginGuessing(room: Room, secret: Color[], now: number): void {
  Object.assign(room, { phase: 'adivinhar', playedMode: room.mode, secret, boards: {}, result: null, winners: [] } satisfies Partial<Room>);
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

const newStats = (): Stats => ({ games: 0, solved: 0, tries: 0, best: null, streak: 0, bestStreak: 0, titles: 0 });
const statsOf = (p: Player): Stats => (p.stats ??= newStats());

const triesOf = (board: Board) => (isSolved(board.guesses) ? board.guesses.length : null);
const scoresOf = (room: Room) =>
  room.players.map((p) => {
    const board = boardAt(room, p.id);
    return { id: p.id, name: p.name, tries: [triesOf(board)], time: board.time ?? 0 };
  });

/** Soma este jogo às estatísticas. Um jogo interrompido, como o de quem perde uma corrida, não conta. */
function countGame(stats: Stats, board: Board): void {
  if (!isOver(board.guesses)) return;
  const tries = triesOf(board);
  stats.games++;
  if (tries === null) return;
  stats.solved++;
  stats.tries += tries;
  stats.best = Math.min(stats.best ?? tries, tries);
}

/** Regista as tentativas deste jogo e, se a ronda ficou completa, dá os pontos. */
function closeGame(room: Room): void {
  for (const p of room.players) if (p.id !== room.setterId) countGame(statsOf(p), boardAt(room, keyOf(room, p.id)));

  const number = (room.rounds.at(-1)?.number ?? 0) + 1;
  const add = (round: Round) => {
    room.rounds = [...room.rounds, round].slice(-MAX_ROUNDS);
    return round;
  };
  if (hasOwnBoards(room.game)) {
    add({ number, winners: room.winners, setters: [], scores: scoresOf(room) });
    return givePoints(room, room.winners);
  }
  const round = room.rounds.find((r) => !r.winners) ?? add({
    number, winners: null, setters: [], scores: room.players.map((p) => ({ id: p.id, name: p.name, tries: [], time: 0 })),
  });
  const { scores, setters } = round;
  // A chave de quem entrou a meio da ronda, ou uma segunda da mesma pessoa, daria jogos a mais a alguém.
  if (!room.setterId || !scores.some((s) => s.id === room.setterId) || setters.includes(room.setterId)) return;
  setters.push(room.setterId);
  const board = boardAt(room, SHARED);
  for (const s of scores) {
    if (s.id === room.setterId) continue;
    s.tries.push(triesOf(board));
    s.time = (s.time ?? 0) + (board.time ?? 0);
  }
  if (setters.length < scores.length) return;
  round.winners = roundWinners(scores);
  givePoints(room, round.winners);
}

function givePoints(room: Room, winners: string[]): void {
  for (const p of room.players) {
    const stats = statsOf(p);
    const won = winners.includes(p.id);
    if (won) p.wins++;
    stats.streak = won ? stats.streak + 1 : 0;
    stats.bestStreak = Math.max(stats.bestStreak, stats.streak);
  }
  if (!room.bestOf) return;
  // Com um empate no topo, joga-se até alguém ficar sozinho à frente.
  const most = Math.max(...room.players.map((p) => p.wins));
  const leaders = room.players.filter((p) => p.wins === most);
  if (most < pointsToWin(room.bestOf) || leaders.length > 1) return;
  room.champion = leaders[0]!.id;
  statsOf(leaders[0]!).titles++;
}

/** Depois de um campeão, ou ao escolher outro campeonato, os pontos recomeçam do zero. */
function beginSeries(room: Room): void {
  if (room.champion || (room.bestOf && room.bestOf !== room.seriesOf)) {
    room.players.forEach((p) => (p.wins = 0));
    room.rounds = [];
    room.champion = null;
  }
  room.seriesOf = room.bestOf;
}

/** O relógio de um tabuleiro arranca quando ele chega a quem o joga. Devolve se arrancou agora. */
export function startClock(room: Room, player: Player, now: number): boolean {
  if (room.phase !== 'adivinhar' || player.id === room.setterId) return false;
  const board = boardAt(room, keyOf(room, player.id));
  // Os tabuleiros gravados por uma versão anterior não têm este campo.
  if ((board.startedAt ?? null) !== null) return false;
  board.startedAt = now;
  return true;
}

/**
 * Faz andar o que já pode andar: jogadas com todos de acordo e tempos esgotados.
 * Ninguém está a contar o tempo no servidor; é o primeiro pedido a chegar depois do prazo que o aplica.
 */
export function settle(room: Room, now: number): void {
  for (const key of keysOf(room)) {
    if (room.phase !== 'adivinhar' || !room.secret) return;
    const board = boardAt(room, key);
    if (isOver(board.guesses)) continue;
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
    if (!isOver(board.guesses)) continue;
    board.time = Math.round((now - (board.startedAt ?? now)) / 1000);
    if (isSolved(board.guesses) && room.game !== 'mesma') return finish(room, 'acertaram', guessers);
  }
  if (room.phase !== 'adivinhar') return;
  // Com tabuleiros próprios, quem já acabou não fica preso à espera de um ausente.
  const patience = room.game === 'mesma' ? GONE_MS : AWAY_MS;
  const isDone = (key: string) =>
    isOver(boardAt(room, key).guesses)
    || (hasOwnBoards(room.game) && guessersOf(room, key).every((p) => now - p.lastSeen >= patience));
  if (keysOf(room).every(isDone)) {
    const scores = room.game === 'mesma' ? scoresOf(room) : [];
    const winners = room.game === 'mesma' ? roundWinners(scores) : [room.setterId];
    const wasSolved = scores.some((s) => s.tries[0] !== null);
    finish(room, wasSolved ? 'acertaram' : 'resistiu', room.players.filter((p) => winners.includes(p.id)));
    room.rev++;
  }
}

// ---------- Entrar e sair

/** Entra na sala, ou recupera o lugar de quem tem o mesmo nome e está ausente. */
export function joinRoom(room: Room, name: string, ids: { id: string; token: string; profile?: string }, now: number): void {
  const existing = room.players.find((p) => p.name.toLowerCase() === name.toLowerCase());
  if (isForOne(room)) requireThat(room.players.length === 0, 'roomFull');
  if (existing) {
    requireThat(!isOnline(existing, now), 'nameTaken');
    existing.token = ids.token;
    existing.profile = ids.profile ?? existing.profile;
    existing.lastSeen = now;
  } else {
    requireThat(room.players.length < MAX_PLAYERS, 'roomFull');
    room.players.push({ ...ids, name, wins: 0, lastSeen: now });
    if (hasOwnBoards(room.game) && room.phase === 'adivinhar') boardAt(room, ids.id).deadline = deadlineFrom(room, now);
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
  const { game = room.game, mode = room.mode, turnSeconds = room.turnSeconds, bestOf = room.bestOf } = options ?? {};
  requireThat(mode === 'pares' || mode === 'unicas', 'badRequest');
  requireThat(TURN_SECONDS.includes(turnSeconds), 'badRequest');
  requireThat(BEST_OF.includes(bestOf), 'badRequest');
  requireThat(game === room.game || (!isForOne(room) && ROOM_GAMES.includes(game)), 'badRequest');
  // Depois da primeira partida o jogo fica fixo, para a classificação não misturar jogos diferentes.
  requireThat(game === room.game || room.round === 0, 'gameFixed');
  Object.assign(room, { game, mode, turnSeconds, bestOf });
}

export function applyAction(room: Room, player: Player, action: Action, now: number): void {
  const isSetter = room.setterId === player.id;
  const isBetweenGames = (room.phase === 'espera' || room.phase === 'fim') && room.game !== 'diario';
  const board = boardAt(room, keyOf(room, player.id));
  const canGuess = room.phase === 'adivinhar' && !isSetter && !isOver(board.guesses);
  switch (action.type) {
    case 'sync':
      return;
    case 'options':
      requireThat(room.players[0] === player, 'hostOnly');
      requireThat(isBetweenGames, 'betweenGames');
      setOptions(room, action.options);
      break;
    case 'start':
      // Dois toques quase ao mesmo tempo não podem saltar a vez a ninguém.
      if (!isBetweenGames) return;
      requireThat(isForOne(room) || room.players.length >= 2, 'needPlayers');
      beginSeries(room);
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
    case 'react': {
      requireThat(typeof action.reaction === 'string' && Object.hasOwn(REACTIONS, action.reaction), 'badRequest');
      const recent = room.reactions.filter((r) => now - r.at < REACTION_MS);
      if (recent.some((r) => r.playerId === player.id && now - r.at < REACTION_PAUSE_MS)) return;
      const n = (room.reactions.at(-1)?.n ?? 0) + 1;
      room.reactions = [...recent, { n, playerId: player.id, reaction: action.reaction, at: now }];
      break;
    }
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
  const isTiming = room.phase === 'adivinhar' && board.deadline !== null && !isOver(board.guesses);
  const startedAt = board.startedAt ?? null;
  const isClockOn = room.phase === 'adivinhar' && startedAt !== null;
  return {
    code: room.code, rev: room.rev, game: room.game, day: room.day, you: player.id, hostId: room.players[0]!.id,
    mode: room.mode, turnSeconds: room.turnSeconds, bestOf: room.bestOf, champion: room.champion, playedMode: room.playedMode,
    phase: room.phase, round: room.round,
    players: room.players.map((p) => ({ id: p.id, name: p.name, wins: p.wins, online: isOnline(p, now), profile: p.profile ?? null, stats: p.stats ?? newStats() })),
    setterId: room.setterId, nextSetterId: nextSetter(room),
    secret: seesSecret ? room.secret : null,
    guesses: board.guesses, draft: board.draft, confirms: board.confirms,
    timeLeft: isTiming ? Math.max(0, board.deadline! - now) : null,
    elapsed: !isClockOn ? null : isOver(board.guesses) ? (board.time ?? 0) * 1000 : now - startedAt,
    rivals: hasOwnBoards(room.game)
      ? room.players.filter((p) => p !== player).map((p) => ({
          id: p.id,
          clues: boardAt(room, p.id).guesses.map(({ colors, positions, missed }) => ({ colors, positions, missed })),
        }))
      : [],
    result: room.result, winners: room.winners,
    rounds: room.rounds.map(({ number, scores, winners }) => ({ number, scores, winners })),
    reactions: room.reactions.filter((r) => now - r.at < REACTION_MS).map(({ n, playerId, reaction }) => ({ n, playerId, reaction })),
  };
}
