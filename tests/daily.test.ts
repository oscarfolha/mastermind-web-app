import { expect, it } from 'vitest';
import { dayNumber, dayOf, resultText } from '../shared/daily.js';

it('o dia muda à meia-noite de Lisboa, também no horário de verão', () => {
  expect(dayOf(Date.parse('2027-01-01T23:59:00Z'))).toBe('2027-01-01');
  expect(dayOf(Date.parse('2027-07-01T23:30:00Z'))).toBe('2027-07-02');
  expect(dayNumber('2027-01-01')).toBe(1);
  expect(dayNumber('2027-07-02')).toBe(183);
});

it('o resultado partilhado tem as pistas mas nunca as cores', () => {
  const text = resultText('Mastermind #1', [
    { code: ['rosa', 'azul', 'verde', 'branco'], colors: 2, positions: 1 },
    { code: [null, null, null, null], colors: 0, positions: 0, missed: true },
    { code: ['azul', 'azul', 'rosa', 'rosa'], colors: 4, positions: 4 },
  ]);
  expect(text).toBe('Mastermind #1 3/12\n⚪2 🔴1\n⏱️\n⚪4 🔴4');
  expect(resultText('D', [{ code: ['rosa', 'azul', 'verde', 'branco'], colors: 0, positions: 0 }])).toContain('X/12');
});
