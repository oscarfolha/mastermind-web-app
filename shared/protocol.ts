/** O que viaja entre o browser e o servidor. */
import type { Color, Draft, Guess, Mode } from './game.js';
import type { ProfileView } from './profile.js';

/**
 * chave: um jogador esconde, os outros adivinham juntos.
 * corrida: todos contra a mesma chave, cada um no seu tabuleiro; ganha o primeiro a acertar.
 * mesma: como a corrida, mas todos jogam até ao fim e ganha quem gastar menos tentativas.
 * solo e diario: um só jogador, chave escolhida pelo servidor.
 */
export type RoomGame = 'chave' | 'corrida' | 'mesma';
export type Game = RoomGame | 'solo' | 'diario';
export const ROOM_GAMES: readonly Game[] = ['chave', 'corrida', 'mesma'] satisfies RoomGame[];
export const hasOwnBoards = (game: Game) => game === 'corrida' || game === 'mesma';
export type Phase = 'espera' | 'escolher' | 'adivinhar' | 'fim';
/** "acertaram": alguém descobriu a chave. "resistiu": esgotaram-se as tentativas. */
export type Result = 'acertaram' | 'resistiu';

/** Segundos por jogada; 0 é sem limite. */
export const TURN_SECONDS = [0, 30, 60, 120] as const;
export type TurnSeconds = (typeof TURN_SECONDS)[number];

/** Campeonato à melhor de quantas rondas; 0 é sem fim. */
export const BEST_OF = [0, 3, 5] as const;
export type BestOf = (typeof BEST_OF)[number];
/** Pontos que fazem um campeão. */
export const pointsToWin = (bestOf: BestOf) => Math.ceil(bestOf / 2);

/** Enviam-se pelo nome; o emoji é só o desenho. */
export const REACTIONS = { riso: '😂', susto: '😱', fogo: '🔥', palmas: '👏', pensar: '🤔', choro: '😭' } as const;
export type Reaction = keyof typeof REACTIONS;
/** Entre duas reações da mesma pessoa. */
export const REACTION_PAUSE_MS = 1000;

export interface ReactionView {
  /** Sobe sempre na mesma sala: o browser mostra só as que ainda não viu. */
  n: number;
  playerId: string;
  reaction: Reaction;
}

export interface Options {
  game: RoomGame;
  mode: Mode;
  turnSeconds: TurnSeconds;
  bestOf: BestOf;
}

/** Desde que o jogador entrou na sala; sobrevive aos campeonatos. */
export interface Stats {
  /** Jogos levados até ao fim, a adivinhar. */
  games: number;
  solved: number;
  /** Soma das tentativas dos jogos em que descobriu. */
  tries: number;
  best: number | null;
  /** Rondas ganhas de seguida: agora e no melhor momento. */
  streak: number;
  bestStreak: number;
  titles: number;
}

export interface PlayerView {
  id: string;
  name: string;
  /** Rondas ganhas neste campeonato; a solo, jogos ganhos. */
  wins: number;
  online: boolean;
  /** Identifica a pessoa no histórico dos outros; null se joga sem código pessoal. */
  profile: string | null;
  stats: Stats;
}

/** O que se vê do tabuleiro de um adversário com tabuleiro próprio: só as pistas. */
export interface RivalView {
  id: string;
  clues: Omit<Guess, 'code'>[];
}

export interface RoundScore {
  id: string;
  name: string;
  /** Tentativas em cada jogo em que adivinhou; null é não ter descoberto. */
  tries: (number | null)[];
  /** Segundos a adivinhar, no total. Falta nas rondas gravadas por uma versão anterior. */
  time?: number;
}

/** Com chave: dura até todos terem escondido uma. Nos outros: um jogo. */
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
  bestOf: BestOf;
  /** Quem ganhou o campeonato que acabou de terminar. */
  champion: string | null;
  /** As cores do jogo que está no tabuleiro: no fim, `mode` já pode ser a do próximo. */
  playedMode: Mode;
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
  /** Milissegundos gastos neste tabuleiro; para quando a chave é descoberta. */
  elapsed: number | null;
  rivals: RivalView[];
  result: Result | null;
  winners: string[];
  /** As últimas rondas, da mais antiga para a mais recente. */
  rounds: RoundView[];
  /** As dos últimos segundos. */
  reactions: ReactionView[];
}

export type Action =
  | { type: 'sync' }
  | { type: 'options'; options: Partial<Options> }
  | { type: 'start' }
  | { type: 'secret'; code: Color[] }
  | { type: 'draft'; draft: Draft }
  | { type: 'confirm'; code: Color[] }
  | { type: 'react'; reaction: Reaction }
  | { type: 'leave' };

export type ApiRequest =
  | { type: 'create'; name: string; key?: string }
  | { type: 'solo' }
  | { type: 'daily'; key?: string }
  | { type: 'join'; code: string; name: string; key?: string }
  | { type: 'profile'; key: string }
  | { type: 'forget'; key: string }
  | (Action & { room: string; token: string });

export interface ApiOk {
  room: RoomView | null;
  /** Só ao criar ou entrar. */
  token?: string;
  /** Só em `profile`; null se ainda não há nada guardado com esse código. */
  profile?: ProfileView | null;
}

/** O servidor só envia códigos; o texto de cada um está em src/i18n.ts, em todas as línguas. */
export type ErrorCode =
  | 'nameRequired' | 'nameTooLong' | 'nameTaken' | 'badRoomCode' | 'roomNotFound' | 'roomFull' | 'notInRoom'
  | 'hostOnly' | 'betweenGames' | 'gameFixed' | 'needPlayers' | 'notYourTurn' | 'breaksRules' | 'draftChanged'
  | 'badKey' | 'badRequest' | 'busy' | 'noDatabase' | 'unknown';

export interface ApiError {
  error: ErrorCode;
  /** A sala ou o lugar já não existem: o cliente deve esquecer a sessão. */
  gone?: boolean;
}
