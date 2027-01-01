/** O código pessoal e o que fica guardado com ele: resultados contra cada pessoa e dias do desafio. */

/** Sem I, O, 0 nem 1, que se confundem ao copiar à mão. São 32: cada letra vale 5 bits. */
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const KEY_LENGTH = 12;

/** Um código novo a partir de bytes ao acaso. Quem o tem vê e apaga o histórico, por isso não pode ser adivinhável. */
export const keyFrom = (bytes: Uint8Array): string =>
  Array.from(bytes.slice(0, KEY_LENGTH), (b) => LETTERS[b % LETTERS.length]).join('');
export const newKey = () => keyFrom(crypto.getRandomValues(new Uint8Array(KEY_LENGTH)));

/** Aceita minúsculas, espaços e traços. Devolve null se não for um código. */
export function parseKey(value: unknown): string | null {
  if (typeof value !== 'string' || value.length > 40) return null;
  const key = value.toUpperCase().replace(/[\s-]/g, '');
  return key.length === KEY_LENGTH && [...key].every((c) => LETTERS.includes(c)) ? key : null;
}
/** ABCDEFGHJKLM → ABCD-EFGH-JKLM */
export const formatKey = (key: string) => key.replace(/(.{4})(?=.)/g, '$1-');

/** O resultado contra outra pessoa, do teu lado. */
export interface RivalRecord {
  id: string;
  name: string;
  won: number;
  lost: number;
  tied: number;
  /** Campeonatos ganhos por ti e por ela. */
  titles: number;
  lostTitles: number;
}

export interface ProfileView {
  /** Do mais recente para o mais antigo. */
  rivals: RivalRecord[];
  /** AAAA-MM-DD → tentativas do desafio do dia; null se não descobriste. */
  days: Record<string, number | null>;
}

const dayBefore = (day: string) => new Date(Date.parse(`${day}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);

/** Dias seguidos a descobrir a chave. A série de hoje só se perde quando o dia acaba. */
export function dailyStreak(days: ProfileView['days'], today: string): { current: number; best: number } {
  const isSolved = (day: string) => typeof days[day] === 'number';
  const runEndingAt = (day: string) => {
    let n = 0;
    for (let d = day; isSolved(d); d = dayBefore(d)) n++;
    return n;
  };
  const current = today in days ? runEndingAt(today) : runEndingAt(dayBefore(today));
  return { current, best: Math.max(0, ...Object.keys(days).map(runEndingAt)) };
}
