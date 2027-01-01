/** Regras puras do jogo. Sem rede, sem relógio, sem armazenamento. */

export const COLORS = ['branco', 'cinzento', 'laranja', 'rosa', 'vermelho', 'azul', 'verde', 'amarelo'] as const;
export type Color = (typeof COLORS)[number];

export const CODE_LENGTH = 4;
export const MAX_GUESSES = 12;

/** "pares": cada cor até 2 vezes. "unicas": nenhuma cor se repete. */
export type Mode = 'pares' | 'unicas';
export const maxPerColor = (mode: Mode): number => (mode === 'pares' ? 2 : 1);

export type Slot = Color | null;
export type Draft = Slot[];
export const emptyDraft = (): Draft => Array<Slot>(CODE_LENGTH).fill(null);

export interface Guess {
  /** Só tem buracos vazios quando o tempo acabou a meio (`missed`). */
  code: Draft;
  /** Branco: cores certas no total, incluindo as que estão no sítio certo. */
  colors: number;
  /** Vermelho: cores certas no sítio certo. */
  positions: number;
  /** O tempo acabou sem jogada completa: conta como tentativa, mas não dá pistas. */
  missed?: boolean;
}

export const isSolved = (guesses: readonly Guess[]) => guesses.at(-1)?.positions === CODE_LENGTH;
/** Neste tabuleiro já não se joga: chave descoberta ou tentativas esgotadas. */
export const isOver = (guesses: readonly Guess[]) => isSolved(guesses) || guesses.length >= MAX_GUESSES;

const count = (slots: readonly Slot[], color: Color) => slots.filter((s) => s === color).length;

export function score(secret: readonly Color[], code: readonly Color[]): Pick<Guess, 'colors' | 'positions'> {
  return {
    colors: COLORS.reduce((sum, c) => sum + Math.min(count(secret, c), count(code, c)), 0),
    positions: code.filter((c, i) => c === secret[i]).length,
  };
}

/** Jogada ainda por completar: 4 buracos, cores conhecidas e limite de repetidas respeitado. */
export function isValidDraft(value: unknown, mode: Mode): value is Draft {
  return (
    Array.isArray(value) &&
    value.length === CODE_LENGTH &&
    value.every((s) => s === null || COLORS.includes(s)) &&
    COLORS.every((c) => count(value, c) <= maxPerColor(mode))
  );
}

export function isValidCode(value: unknown, mode: Mode): value is Color[] {
  return isValidDraft(value, mode) && value.every((s) => s !== null);
}

/** Uma chave ao acaso, com todas as chaves válidas igualmente prováveis. `randomInt(n)` dá um inteiro de 0 a n-1. */
export function randomCode(mode: Mode, randomInt: (max: number) => number): Color[] {
  for (;;) {
    const code = Array.from({ length: CODE_LENGTH }, () => COLORS[randomInt(COLORS.length)]!);
    if (isValidCode(code, mode)) return code;
  }
}

export const sameDraft = (a: readonly Slot[], b: readonly Slot[]) =>
  a.length === b.length && a.every((s, i) => s === b[i]);

/** Quantas vezes ainda se pode usar esta cor. */
export const remaining = (draft: Draft, color: Color, mode: Mode) => maxPerColor(mode) - count(draft, color);

/** Larga uma cor da paleta num buraco. Devolve a mesma jogada se a regra não deixar. */
export function placeColor(draft: Draft, slot: number, color: Color, mode: Mode): Draft {
  const next = draft.with(slot, color);
  return isValidDraft(next, mode) ? next : draft;
}

export const swapSlots = (draft: Draft, from: number, to: number): Draft =>
  draft.with(to, draft[from] ?? null).with(from, draft[to] ?? null);
