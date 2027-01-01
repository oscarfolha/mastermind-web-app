import { expect, it } from 'vitest';
import { score, type Color, type Guess } from '../shared/game.js';
import { review } from '../shared/review.js';

const SECRET: Color[] = ['vermelho', 'azul', 'verde', 'amarelo'];
const play = (code: Color[]): Guess => ({ code, ...score(SECRET, code) });

it('conta as chaves possíveis e escolhe a jogada que eliminou mais', () => {
  const { steps, best } = review(
    [play(['vermelho', 'verde', 'branco', 'rosa']), play(['branco', 'rosa', 'cinzento', 'laranja']), play(SECRET)], 'unicas',
  );
  // 8 × 7 × 6 × 5 chaves sem repetidas.
  expect(steps[0]!.before).toBe(1680);
  expect(steps[1]!.before).toBe(steps[0]!.after);
  expect(steps[2]!.after).toBe(1);
  expect(steps.every((s) => s.after <= s.before)).toBe(true);
  expect(steps[best]!.after / steps[best]!.before).toBe(Math.min(...steps.map((s) => s.after / s.before)));
});

it('uma tentativa perdida por falta de tempo não elimina nada', () => {
  const missed: Guess = { code: ['azul', null, null, null], colors: 0, positions: 0, missed: true };
  expect(review([missed], 'pares')).toEqual({ steps: [{ before: 3864, after: 3864 }], best: -1 });
  expect(review([], 'pares')).toEqual({ steps: [], best: -1 });
});
