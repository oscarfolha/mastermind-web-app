/** As notas de quem adivinha: palpites por buraco, cores postas de parte e certezas. Nunca saem do browser. */
import { CODE_LENGTH, COLORS, type Color } from './game.js';

/** Zonas 0 a 3: cores possíveis em cada buraco. Depois as de baixo. */
export type Notes = readonly (readonly Color[])[];
/** Fora da chave. */
export const OUT = CODE_LENGTH;
/** Dentro da chave, sem saber onde. */
export const IN = OUT + 1;
/** A cor certa de cada buraco: uma só por zona. */
export const SURE = IN + 1;
const ZONES = SURE + CODE_LENGTH;

export const emptyNotes = (): Notes => Array.from({ length: ZONES }, () => []);

export const removeNote = (notes: Notes, zone: number, color: Color): Notes =>
  notes.map((colors, i) => (i === zone ? colors.filter((c) => c !== color) : colors));

/** Há alguma certeza: uma cor de dentro ou no sítio certo. */
export const hasSure = (notes: Notes): boolean => notes.slice(IN).some((z) => z.length > 0);

/** Uma cor posta fora sai de todo o lado, e vice-versa. Ao ganhar posição certa, deixa de estar só dentro. */
export const addNote = (notes: Notes, zone: number, color: Color): Notes =>
  notes.map((colors, i) => {
    if (i === zone) return zone >= SURE ? [color] : colors.includes(color) ? colors : [...colors, color];
    return zone === OUT || i === OUT || (zone >= SURE && i === IN) ? colors.filter((c) => c !== color) : colors;
  });

/** Lê as notas guardadas para este jogo; as de outro jogo não servem. */
export function parseNotes(saved: string | null, game: string): Notes {
  try {
    const { game: savedGame, notes } = JSON.parse(saved ?? '') as { game: string; notes: Notes };
    const valid = savedGame === game && (notes.length === ZONES || notes.length === OUT + 1) && notes.every((z) => z.every((c) => COLORS.includes(c)));
    // As notas da versão anterior não tinham certezas.
    return valid ? emptyNotes().map((empty, i) => notes[i] ?? empty) : emptyNotes();
  } catch {
    return emptyNotes();
  }
}
export const formatNotes = (notes: Notes, game: string): string => JSON.stringify({ game, notes });
