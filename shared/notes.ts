/** As notas de quem adivinha: cores guardadas por buraco, e as que já pôs de parte. Nunca saem do browser. */
import { CODE_LENGTH, COLORS, type Color } from './game.js';

/** Zonas 0 a 3: os buracos. A última: fora da chave. */
export type Notes = readonly (readonly Color[])[];
export const OUT = CODE_LENGTH;

export const emptyNotes = (): Notes => Array.from({ length: CODE_LENGTH + 1 }, () => []);

export const removeNote = (notes: Notes, zone: number, color: Color): Notes =>
  notes.map((colors, i) => (i === zone ? colors.filter((c) => c !== color) : colors));

/** Uma cor está fora ou é possível, nunca as duas. */
export const addNote = (notes: Notes, zone: number, color: Color): Notes =>
  notes.map((colors, i) => {
    if (i === zone) return colors.includes(color) ? colors : [...colors, color];
    return zone === OUT || i === OUT ? colors.filter((c) => c !== color) : colors;
  });

/** Lê as notas guardadas para este jogo; as de outro jogo não servem. */
export function parseNotes(saved: string | null, game: string): Notes {
  try {
    const { game: savedGame, notes } = JSON.parse(saved ?? '') as { game: string; notes: Notes };
    const valid = savedGame === game && notes.length === CODE_LENGTH + 1 && notes.every((z) => z.every((c) => COLORS.includes(c)));
    return valid ? notes : emptyNotes();
  } catch {
    return emptyNotes();
  }
}
export const formatNotes = (notes: Notes, game: string): string => JSON.stringify({ game, notes });
