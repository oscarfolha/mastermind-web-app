import { expect, it } from 'vitest';
import { OUT, addNote, emptyNotes, formatNotes, parseNotes, removeNote } from '../shared/notes.js';

it('uma cor pode estar em vários buracos, mas não ao mesmo tempo fora', () => {
  let notes = addNote(addNote(addNote(emptyNotes(), 0, 'azul'), 2, 'azul'), 2, 'azul');
  expect(notes).toEqual([['azul'], [], ['azul'], [], []]);
  notes = addNote(notes, OUT, 'azul');
  expect(notes).toEqual([[], [], [], [], ['azul']]);
  notes = addNote(notes, 1, 'azul');
  expect(notes).toEqual([[], ['azul'], [], [], []]);
  expect(removeNote(notes, 1, 'azul')).toEqual(emptyNotes());
});

it('só recupera as notas do mesmo jogo, e aguenta lixo', () => {
  const notes = addNote(emptyNotes(), 3, 'rosa');
  const saved = formatNotes(notes, '123456-2');
  expect(parseNotes(saved, '123456-2')).toEqual(notes);
  for (const bad of [null, 'x', '{}', '{"game":"123456-2","notes":[["x"],[],[],[],[]]}']) expect(parseNotes(bad, '123456-2')).toEqual(emptyNotes());
  expect(parseNotes(saved, '123456-3')).toEqual(emptyNotes());
});
