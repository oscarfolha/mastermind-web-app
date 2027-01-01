/** O desafio do dia: a mesma chave para toda a gente, das 0h às 24h de Lisboa. */
import { CODE_LENGTH, MAX_GUESSES, type Guess } from './game.js';

const FIRST_DAY = Date.UTC(2027, 0, 1);

/** AAAA-MM-DD em Lisboa. */
export const dayOf = (now: number): string =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Lisbon', dateStyle: 'short' }).format(now);

export const dayNumber = (day: string): number => Math.round((Date.parse(`${day}T00:00:00Z`) - FIRST_DAY) / 86_400_000) + 1;

/** O resultado para partilhar: só as pistas, nunca as cores. */
export function resultText(title: string, guesses: readonly Guess[]): string {
  const solved = guesses.at(-1)?.positions === CODE_LENGTH;
  const rows = guesses.map((g) => (g.missed ? '⏱️' : `⚪${g.colors} 🔴${g.positions}`));
  return [`${title} ${solved ? guesses.length : 'X'}/${MAX_GUESSES}`, ...rows].join('\n');
}
