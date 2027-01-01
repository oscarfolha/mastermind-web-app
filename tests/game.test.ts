import { describe, expect, it } from 'vitest';
import { isValidCode, placeColor, randomCode, remaining, score, swapSlots, type Color, type Draft } from '../shared/game.js';

const secret: Color[] = ['vermelho', 'azul', 'verde', 'amarelo'];

describe('pontuação', () => {
  it('o branco conta todas as cores certas, incluindo as bem colocadas', () => {
    expect(score(secret, ['vermelho', 'verde', 'branco', 'rosa'])).toEqual({ colors: 2, positions: 1 });
  });
  it.each<[Color[], number, number]>([
    [['vermelho', 'azul', 'verde', 'amarelo'], 4, 4],
    [['amarelo', 'verde', 'azul', 'vermelho'], 4, 0],
    [['branco', 'rosa', 'cinzento', 'laranja'], 0, 0],
    [['vermelho', 'vermelho', 'branco', 'branco'], 1, 1],
  ])('%j dá %i cores e %i posições', (code, colors, positions) => {
    expect(score(secret, code)).toEqual({ colors, positions });
  });
  it('conta repetidas só até ao número que existe na chave', () => {
    expect(score(['azul', 'azul', 'rosa', 'verde'], ['rosa', 'azul', 'rosa', 'azul'])).toEqual({ colors: 3, positions: 2 });
  });
});

describe('repetidas', () => {
  it('no modo pares aceita dois pares mas não três iguais', () => {
    expect(isValidCode(['azul', 'azul', 'rosa', 'rosa'], 'pares')).toBe(true);
    expect(isValidCode(['azul', 'azul', 'azul', 'rosa'], 'pares')).toBe(false);
  });
  it('no modo únicas não aceita nenhuma repetida', () => {
    expect(isValidCode(secret, 'unicas')).toBe(true);
    expect(isValidCode(['azul', 'azul', 'rosa', 'verde'], 'unicas')).toBe(false);
  });
  it('recusa jogadas incompletas, cores inventadas e lixo', () => {
    expect(isValidCode(['azul', null, 'rosa', 'verde'], 'pares')).toBe(false);
    expect(isValidCode(['azul', 'roxo', 'rosa', 'verde'], 'pares')).toBe(false);
    expect(isValidCode('azul', 'pares')).toBe(false);
  });
});

describe('chave ao acaso', () => {
  it.each(['pares', 'unicas'] as const)('respeita o modo %s', (mode) => {
    const random = (max: number) => Math.floor(Math.random() * max);
    const codes = Array.from({ length: 500 }, () => randomCode(mode, random));
    expect(codes.every((c) => isValidCode(c, mode))).toBe(true);
    // No modo pares, as repetidas têm mesmo de aparecer.
    expect(codes.some((c) => new Set(c).size < 4)).toBe(mode === 'pares');
  });
});

describe('montar a jogada', () => {
  const draft: Draft = ['azul', null, null, null];
  it('coloca, conta o que resta e respeita o limite', () => {
    const two = placeColor(draft, 1, 'azul', 'pares');
    expect(two).toEqual(['azul', 'azul', null, null]);
    expect(remaining(two, 'azul', 'pares')).toBe(0);
    expect(placeColor(two, 2, 'azul', 'pares')).toBe(two);
    expect(placeColor(draft, 1, 'azul', 'unicas')).toBe(draft);
  });
  it('troca dois buracos', () => {
    expect(swapSlots(['azul', null, 'rosa', null], 0, 2)).toEqual(['rosa', null, 'azul', null]);
  });
});
