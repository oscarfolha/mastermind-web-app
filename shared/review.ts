/** Rever um jogo acabado: quantas chaves cada jogada deixou em aberto. */
import { COLORS, isValidCode, score, type Color, type Guess, type Mode } from './game.js';

export interface ReviewStep {
  /** Chaves que as pistas ainda permitiam, antes e depois da jogada. */
  before: number;
  after: number;
}

const allCodes = (mode: Mode): Color[][] =>
  COLORS.flatMap((a) => COLORS.flatMap((b) => COLORS.flatMap((c) => COLORS.map((d) => [a, b, c, d]))))
    .filter((code) => isValidCode(code, mode));

/** A melhor jogada é a que eliminou a maior parte das chaves; `best` é -1 se nenhuma eliminou. */
export function review(guesses: Guess[], mode: Mode): { steps: ReviewStep[]; best: number } {
  let open = allCodes(mode);
  const steps = guesses.map((guess) => {
    const before = open.length;
    const { code } = guess;
    if (!guess.missed && isValidCode(code, mode)) {
      open = open.filter((secret) => {
        const clues = score(secret, code);
        return clues.colors === guess.colors && clues.positions === guess.positions;
      });
    }
    return { before, after: open.length };
  });
  const left = steps.map((s) => s.after / s.before);
  const lowest = Math.min(...left);
  return { steps, best: lowest < 1 ? left.indexOf(lowest) : -1 };
}
