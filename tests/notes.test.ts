import { expect, it } from 'vitest';
import type { Color } from '../shared/game.js';
import { IN, OUT, addNote, emptyNotes, formatNotes, hasSure, parseNotes, removeNote } from '../shared/notes.js';

const zones = (filled: Record<number, Color[]>) => emptyNotes().map((_, i) => filled[i] ?? []);

it('uma cor de dentro ganha posição, cada buraco tem uma só, e fora anula tudo', () => {
  let notes = addNote(addNote(addNote(emptyNotes(), IN, 'azul'), IN, 'rosa'), IN, 'rosa');
  expect(notes).toEqual(zones({ [IN]: ['azul', 'rosa'] }));
  notes = addNote(notes, 1, 'azul');
  expect(notes).toEqual(zones({ [IN]: ['rosa'], 1: ['azul'] }));
  // A mesma cor pode voltar a estar dentro: com "até 2 iguais" há duas.
  expect(addNote(notes, IN, 'azul')[1]).toEqual(['azul']);
  notes = addNote(notes, 1, 'verde');
  expect(notes[1]).toEqual(['verde']);
  expect(hasSure(notes)).toBe(true);
  notes = addNote(addNote(notes, OUT, 'verde'), OUT, 'rosa');
  expect(notes).toEqual(zones({ [OUT]: ['verde', 'rosa'] }));
  expect(hasSure(notes)).toBe(false);
  expect(addNote(notes, IN, 'rosa')).toEqual(zones({ [OUT]: ['verde'], [IN]: ['rosa'] }));
  expect(removeNote(notes, OUT, 'rosa')).toEqual(zones({ [OUT]: ['verde'] }));
});

it('das notas da versão anterior só aproveita as cores de fora', () => {
  expect(parseNotes('{"game":"1-1","notes":[["azul"],[],[],[],["rosa"]]}', '1-1')).toEqual(zones({ [OUT]: ['rosa'] }));
});

it('só recupera as notas do mesmo jogo, e aguenta lixo', () => {
  const notes = addNote(emptyNotes(), 3, 'rosa');
  const saved = formatNotes(notes, '123456-2');
  expect(parseNotes(saved, '123456-2')).toEqual(notes);
  for (const bad of [null, 'x', '{}', '{"game":"123456-2","notes":[[],[]]}', '{"game":"123456-2","notes":[["x"],[],[],[],[],[]]}']) expect(parseNotes(bad, '123456-2')).toEqual(emptyNotes());
  expect(parseNotes(saved, '123456-3')).toEqual(emptyNotes());
});
