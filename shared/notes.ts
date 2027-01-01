/** As notas de quem adivinha: o que já sabe sobre cada cor. Nunca saem do browser. */
import { CODE_LENGTH, COLORS, type Color } from './game.js';

/** Zonas 0 a 3: a cor certa de cada buraco, uma só por zona. Depois as de baixo. */
export type Notes = readonly (readonly Color[])[];
/** Fora da chave. */
export const OUT = CODE_LENGTH;
/** Dentro da chave, sem saber onde. */
export const IN = OUT + 1;
const ZONES = IN + 1;

export const isSpot = (zone: number): boolean => zone < CODE_LENGTH;
export const emptyNotes = (): Notes => Array.from({ length: ZONES }, () => []);

/** Há alguma certeza: uma cor de dentro ou no sítio certo. */
export const hasSure = (notes: Notes): boolean => notes.some((colors, i) => i !== OUT && colors.length > 0);

export const removeNote = (notes: Notes, zone: number, color: Color): Notes =>
  notes.map((colors, i) => (i === zone ? colors.filter((c) => c !== color) : colors));

/** Uma cor posta fora sai de todo o lado, e vice-versa. Ao ganhar posição certa, deixa de estar só dentro. */
export const addNote = (notes: Notes, zone: number, color: Color): Notes =>
  notes.map((colors, i) => {
    if (i === zone) return isSpot(zone) ? [color] : colors.includes(color) ? colors : [...colors, color];
    return zone === OUT || i === OUT || (isSpot(zone) && i === IN) ? colors.filter((c) => c !== color) : colors;
  });

/** Lê as notas guardadas para este jogo; as de outro jogo não servem. */
export function parseNotes(saved: string | null, game: string): Notes {
  try {
    const { game: savedGame, notes } = JSON.parse(saved ?? '') as { game: string; notes: Notes };
    if (savedGame !== game || !notes.every((z) => z.every((c) => COLORS.includes(c)))) return emptyNotes();
    // Na versão anterior eram 5 zonas, e as dos buracos guardavam palpites: só as cores de fora ainda valem.
    if (notes.length === OUT + 1) return emptyNotes().map((empty, i) => (i === OUT ? notes[OUT]! : empty));
    return notes.length === ZONES ? notes : emptyNotes();
  } catch {
    return emptyNotes();
  }
}
export const formatNotes = (notes: Notes, game: string): string => JSON.stringify({ game, notes });
