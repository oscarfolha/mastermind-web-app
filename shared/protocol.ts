/** O que viaja entre o browser e o servidor. */
import type { Color, Draft, Guess, Mode } from './game.js';

/**
 * chave: um jogador esconde, os outros adivinham juntos. corrida: todos contra a mesma chave, cada um no seu tabuleiro.
 * solo e diario: um só jogador, chave escolhida pelo servidor.
 */
export type Game = 'chave' | 'corrida' | 'solo' | 'diario';
export type Phase = 'espera' | 'escolher' | 'adivinhar' | 'fim';
/** "acertaram": alguém descobriu a chave. "resistiu": esgotaram-se as tentativas. */
export type Result = 'acertaram' | 'resistiu';

/** Segundos por jogada; 0 é sem limite. */
export const TURN_SECONDS = [0, 30, 60, 120] as const;
export type TurnSeconds = (typeof TURN_SECONDS)[number];

export interface Options {
  game: 'chave' | 'corrida';
  mode: Mode;
  turnSeconds: TurnSeconds;
}

export interface PlayerView {
  id: string;
  name: string;
  /** Rondas ganhas; a solo, jogos ganhos. */
  wins: number;
  online: boolean;
}

/** O que se vê do tabuleiro de um adversário numa corrida: só as pistas. */
export interface RivalView {
  id: string;
  clues: Omit<Guess, 'code'>[];
}

export interface RoundScore {
  id: string;
  name: string;
  /** Tentativas em cada jogo em que adivinhou; null é não ter descoberto. */
  tries: (number | null)[];
}

/** Com chave: dura até todos terem escondido uma. Na corrida: um jogo. */
export interface RoundView {
  number: number;
  scores: RoundScore[];
  /** null enquanto a ronda está aberta; vazio se empatou. */
  winners: string[] | null;
}

export interface RoomView {
  code: string;
  rev: number;
  game: Game;
  /** AAAA-MM-DD, só no desafio do dia. */
  day: string | null;
  you: string;
  hostId: string;
  mode: Mode;
  turnSeconds: TurnSeconds;
  phase: Phase;
  round: number;
  players: PlayerView[];
  setterId: string | null;
  nextSetterId: string | null;
  /** null enquanto não a puderes ver. */
  secret: Color[] | null;
  /** O teu tabuleiro, ou o da equipa. */
  guesses: Guess[];
  draft: Draft;
  confirms: string[];
  /** Milissegundos que faltam para esta jogada. Relativo, porque os relógios dos aparelhos não coincidem. */
  timeLeft: number | null;
  rivals: RivalView[];
  result: Result | null;
  winners: string[];
  /** As últimas rondas, da mais antiga para a mais recente. */
  rounds: RoundView[];
}

export type Action =
  | { type: 'sync' }
  | { type: 'options'; options: Partial<Options> }
  | { type: 'start' }
  | { type: 'secret'; code: Color[] }
  | { type: 'draft'; draft: Draft }
  | { type: 'confirm'; code: Color[] }
  | { type: 'leave' };

export type ApiRequest =
  | { type: 'create'; name: string }
  | { type: 'solo' }
  | { type: 'daily' }
  | { type: 'join'; code: string; name: string }
  | (Action & { room: string; token: string });

export interface ApiOk {
  room: RoomView | null;
  /** Só ao criar ou entrar. */
  token?: string;
}

/** O servidor só envia códigos; o texto de cada um está em src/i18n.ts, em todas as línguas. */
export type ErrorCode =
  | 'nameRequired' | 'nameTooLong' | 'nameTaken' | 'badRoomCode' | 'roomNotFound' | 'roomFull' | 'notInRoom'
  | 'hostOnly' | 'betweenGames' | 'needPlayers' | 'notYourTurn' | 'breaksRules' | 'draftChanged'
  | 'badRequest' | 'busy' | 'noDatabase' | 'unknown';

export interface ApiError {
  error: ErrorCode;
  /** A sala ou o lugar já não existem: o cliente deve esquecer a sessão. */
  gone?: boolean;
}
