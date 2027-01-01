/** Quem ganha uma ronda: menos tentativas e, com as mesmas, menos tempo. */
import { MAX_GUESSES } from './game.js';
import type { RoundScore } from './protocol.js';

type Score = Pick<RoundScore, 'tries' | 'time'>;

/** Não descobrir vale mais uma do que o máximo. */
export const totalTries = (s: Score) => s.tries.reduce<number>((sum, n) => sum + (n ?? MAX_GUESSES + 1), 0);

/** Os melhores. Vazio se empataram todos ou se os melhores nunca descobriram a chave. */
export function roundWinners(scores: RoundScore[]): string[] {
  const fewest = Math.min(...scores.map(totalTries));
  const tied = scores.filter((s) => totalTries(s) === fewest);
  if (tied.every((s) => s.tries.every((n) => n === null))) return [];
  const fastest = Math.min(...tied.map((s) => s.time ?? 0));
  const best = tied.filter((s) => (s.time ?? 0) === fastest);
  return best.length === scores.length ? [] : best.map((s) => s.id);
}

/** Alguém fez as mesmas tentativas que quem ganhou, e perdeu por ter demorado mais. */
export function wasDecidedByTime(scores: RoundScore[], winners: string[]): boolean {
  const winner = scores.find((s) => winners.includes(s.id));
  return !!winner && scores.some((s) => !winners.includes(s.id) && totalTries(s) === totalTries(winner));
}
