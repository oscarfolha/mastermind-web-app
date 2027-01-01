import { expect, it } from 'vitest';
import type { Color } from '../shared/game.js';
import { IN, OUT, SURE, addNote, emptyNotes, formatNotes, hasSure, parseNotes, removeNote } from '../shared/notes.js';

const zones = (filled: Record<number, Color[]>) => emptyNotes().map((_, i) => filled[i] ?? []);

it('uma cor pode estar em vários buracos, mas não ao mesmo tempo fora', () => {
  let notes = addNote(addNote(addNote(emptyNotes(), 0, 'azul'), 2, 'azul'), 2, 'azul');
  expect(notes).toEqual(zones({ 0: ['azul'], 2: ['azul'] }));
  notes = addNote(notes, OUT, 'azul');
  expect(notes).toEqual(zones({ [OUT]: ['azul'] }));
  notes = addNote(notes, 1, 'azul');
  expect(notes).toEqual(zones({ 1: ['azul'] }));
  expect(removeNote(notes, 1, 'azul')).toEqual(emptyNotes());
});

it('certezas: uma cor de dentro ganha posição, cada buraco tem uma só, e fora anula tudo', () => {
  let notes = addNote(addNote(emptyNotes(), IN, 'azul'), IN, 'rosa');
  expect(hasSure(notes)).toBe(true);
  notes = addNote(notes, SURE + 1, 'azul');
  expect(notes).toEqual(zones({ [IN]: ['rosa'], [SURE + 1]: ['azul'] }));
  // A mesma cor pode voltar a estar dentro: com "até 2 iguais" há duas.
  expect(addNote(notes, IN, 'azul')[SURE + 1]).toEqual(['azul']);
  notes = addNote(notes, SURE + 1, 'verde');
  expect(notes[SURE + 1]).toEqual(['verde']);
  notes = addNote(addNote(notes, OUT, 'verde'), OUT, 'rosa');
  expect(notes).toEqual(zones({ [OUT]: ['verde', 'rosa'] }));
  expect(hasSure(notes)).toBe(false);
});

it('lê as notas guardadas antes de haver certezas', () => {
  expect(parseNotes('{"game":"1-1","notes":[["azul"],[],[],[],["rosa"]]}', '1-1')).toEqual(zones({ 0: ['azul'], [OUT]: ['rosa'] }));
});

it('só recupera as notas do mesmo jogo, e aguenta lixo', () => {
  const notes = addNote(emptyNotes(), 3, 'rosa');
  const saved = formatNotes(notes, '123456-2');
  expect(parseNotes(saved, '123456-2')).toEqual(notes);
  for (const bad of [null, 'x', '{}', '{"game":"123456-2","notes":[["x"],[],[],[],[]]}']) expect(parseNotes(bad, '123456-2')).toEqual(emptyNotes());
  expect(parseNotes(saved, '123456-3')).toEqual(emptyNotes());
});
