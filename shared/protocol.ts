/** O que viaja entre o browser e a função. */
import type { Color, Draft, Guess, Mode } from './game.js';

export type Phase = 'espera' | 'escolher' | 'adivinhar' | 'fim';
/** "acertaram": descobriram a chave. "resistiu": esgotaram as tentativas. */
export type Result = 'acertaram' | 'resistiu';

export interface PlayerView {
  id: string;
  name: string;
  wins: number;
  online: boolean;
}

export interface RoomView {
  code: string;
  /** Um só jogador, contra uma chave escolhida pelo servidor. */
  solo: boolean;
  rev: number;
  you: string;
  hostId: string;
  mode: Mode;
  phase: Phase;
  round: number;
  players: PlayerView[];
  setterId: string | null;
  nextSetterId: string | null;
  /** null enquanto não a puderes ver. */
  secret: Color[] | null;
  guesses: Guess[];
  draft: Draft;
  confirms: string[];
  result: Result | null;
}

export type Action =
  | { type: 'sync' }
  | { type: 'mode'; mode: Mode }
  | { type: 'start' }
  | { type: 'secret'; code: Color[] }
  | { type: 'draft'; draft: Draft }
  | { type: 'confirm'; code: Color[] }
  | { type: 'leave' };

export type ApiRequest =
  | { type: 'create'; name: string }
  | { type: 'solo' }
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
