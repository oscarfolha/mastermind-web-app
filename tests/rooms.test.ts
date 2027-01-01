import { beforeEach, describe, expect, it } from 'vitest';
import { handle } from '../server/handler.js';
import { memoryStore, type Store } from '../server/store.js';
import type { Color } from '../shared/game.js';
import type { Action, ApiError, ApiOk, RoomView } from '../shared/protocol.js';

const SECRET: Color[] = ['vermelho', 'azul', 'verde', 'amarelo'];
const WRONG: Color[] = ['branco', 'rosa', 'cinzento', 'laranja'];

let store: Store;
let now: number;
beforeEach(() => {
  store = memoryStore();
  now = 1_000_000;
});

const call = async (body: unknown) => (await handle(store, body, now)).body as ApiOk & ApiError;

interface Seat { token: string; code: string; id: string }
const toSeat = (r: ApiOk): Seat => ({ token: r.token!, code: r.room!.code, id: r.room!.you });
const create = async (name: string) => toSeat(await call({ type: 'create', name }));
const join = async (code: string, name: string) => toSeat(await call({ type: 'join', code, name }));
const act = (s: Seat, action: Action) => call({ ...action, room: s.code, token: s.token });
const sync = async (s: Seat): Promise<RoomView> => (await act(s, { type: 'sync' })).room!;

async function guess(s: Seat, code: Color[]) {
  await act(s, { type: 'draft', draft: code });
  return act(s, { type: 'confirm', code });
}

async function duel() {
  const ana = await create('Ana');
  const rui = await join(ana.code, 'Rui');
  await act(ana, { type: 'start' });
  return { ana, rui };
}

describe('sala', () => {
  it('tem código de 6 dígitos e junta pelo nome', async () => {
    const ana = await create('  Ana ');
    expect(ana.code).toMatch(/^\d{6}$/);
    await join(ana.code, 'Rui');
    expect((await sync(ana)).players.map((p) => p.name)).toEqual(['Ana', 'Rui']);
  });
  it('recusa código errado, sala inexistente e nome vazio', async () => {
    expect((await call({ type: 'join', code: '12', name: 'Rui' })).error).toBe('badRoomCode');
    expect(await call({ type: 'join', code: '000000', name: 'Rui' })).toMatchObject({ gone: true });
    expect((await call({ type: 'create', name: '  ' })).error).toBe('nameRequired');
    expect((await call(null)).error).toBeTruthy();
  });
  it('só devolve o lugar a um nome repetido depois de 30 s de ausência', async () => {
    const ana = await create('Ana');
    expect((await call({ type: 'join', code: ana.code, name: 'ana' })).error).toBe('nameTaken');
    now += 31_000;
    const back = await join(ana.code, 'ana');
    expect(back.id).toBe(ana.id);
    expect(await act(ana, { type: 'sync' })).toMatchObject({ gone: true });
  });
  it('não perde ninguém quando vários entram ao mesmo tempo', async () => {
    const ana = await create('Ana');
    await Promise.all(['Rui', 'Eva', 'Zé', 'Bia'].map((n) => join(ana.code, n)));
    expect((await sync(ana)).players).toHaveLength(5);
  });
  it('apaga a sala e o ranking quando sai o último', async () => {
    const ana = await create('Ana');
    await act(ana, { type: 'leave' });
    expect(await call({ type: 'join', code: ana.code, name: 'Ana' })).toMatchObject({ error: 'roomNotFound' });
  });
  it('avisa quando falta o Redis', async () => {
    expect(await handle(null, { type: 'create', name: 'Ana' })).toMatchObject({ status: 503 });
  });
});

describe('1 contra 1', () => {
  it('nunca envia a chave a quem está a adivinhar', async () => {
    const { ana, rui } = await duel();
    const forSetter = await act(ana, { type: 'secret', code: SECRET });
    expect(forSetter.room!.secret).toEqual(SECRET);
    const raw = await act(rui, { type: 'sync' });
    expect(raw.room!.secret).toBeNull();
    expect(JSON.stringify(raw)).not.toContain(ana.token);
    expect((await act(rui, { type: 'secret', code: SECRET })).error).toBeTruthy();
  });
  it('acerta, soma a vitória e no jogo seguinte trocam de papel', async () => {
    const { ana, rui } = await duel();
    await act(ana, { type: 'secret', code: SECRET });
    expect((await guess(rui, ['vermelho', 'verde', 'branco', 'rosa'])).room!.guesses[0]).toMatchObject({ colors: 2, positions: 1 });
    const end = (await guess(rui, SECRET)).room!;
    expect(end).toMatchObject({ phase: 'fim', result: 'acertaram', secret: SECRET, nextSetterId: rui.id });
    expect(end.players.map((p) => p.wins)).toEqual([0, 1]);

    await Promise.all([act(ana, { type: 'start' }), act(rui, { type: 'start' })]);
    expect(await sync(ana)).toMatchObject({ phase: 'escolher', setterId: rui.id, round: 2, guesses: [], secret: null });
  });
  it('à 12.ª tentativa falhada ganha quem escolheu', async () => {
    const { ana, rui } = await duel();
    await act(ana, { type: 'secret', code: SECRET });
    for (let i = 0; i < 11; i++) await guess(rui, WRONG);
    expect((await sync(rui)).phase).toBe('adivinhar');
    const end = (await guess(rui, WRONG)).room!;
    expect(end).toMatchObject({ phase: 'fim', result: 'resistiu' });
    expect(end.players.map((p) => p.wins)).toEqual([1, 0]);
  });
  it('aplica o modo sem repetidas à chave e às jogadas', async () => {
    const ana = await create('Ana');
    const rui = await join(ana.code, 'Rui');
    expect((await act(rui, { type: 'mode', mode: 'unicas' })).error).toBeTruthy();
    await act(ana, { type: 'mode', mode: 'unicas' });
    await act(ana, { type: 'start' });
    expect((await act(ana, { type: 'secret', code: ['azul', 'azul', 'rosa', 'verde'] })).error).toBeTruthy();
    await act(ana, { type: 'secret', code: SECRET });
    expect((await act(rui, { type: 'draft', draft: ['azul', 'azul', null, null] })).error).toBeTruthy();
    expect((await act(ana, { type: 'mode', mode: 'pares' })).error).toBe('betweenGames');
  });
  it('volta à espera se o adversário sair', async () => {
    const { ana, rui } = await duel();
    expect((await act(rui, { type: 'leave' })).room).toBeNull();
    expect(await sync(ana)).toMatchObject({ phase: 'espera', setterId: null });
  });
});

describe('sozinho', () => {
  it('o servidor escolhe a chave, não a mostra, e conta as vitórias', async () => {
    const me = toSeat(await call({ type: 'solo' }));
    await act(me, { type: 'mode', mode: 'unicas' });
    const started = (await act(me, { type: 'start' })).room!;
    expect(started).toMatchObject({ solo: true, phase: 'adivinhar', setterId: null, secret: null, round: 1 });

    const saved = JSON.parse((await store.get(`sala:${me.code}`))!) as { secret: Color[] };
    expect(new Set(saved.secret).size).toBe(4);
    const end = (await guess(me, saved.secret)).room!;
    expect(end).toMatchObject({ phase: 'fim', result: 'acertaram', secret: saved.secret });
    expect(end.players[0]!.wins).toBe(1);
    expect((await act(me, { type: 'start' })).room).toMatchObject({ phase: 'adivinhar', round: 2, guesses: [], secret: null });
  });
  it('ninguém pode entrar', async () => {
    const me = toSeat(await call({ type: 'solo' }));
    expect((await call({ type: 'join', code: me.code, name: 'Rui' })).error).toBe('roomFull');
  });
});

describe('vários a adivinhar', () => {
  async function trio() {
    const ana = await create('Ana');
    const rui = await join(ana.code, 'Rui');
    const eva = await join(ana.code, 'Eva');
    await act(ana, { type: 'start' });
    await act(ana, { type: 'secret', code: SECRET });
    return { ana, rui, eva };
  }
  it('só envia quando todos confirmam, e mudar anula as confirmações', async () => {
    const { rui, eva } = await trio();
    expect((await guess(rui, WRONG)).room).toMatchObject({ guesses: [], confirms: [rui.id] });
    await act(eva, { type: 'draft', draft: SECRET });
    expect((await sync(rui)).confirms).toEqual([]);
    expect((await act(rui, { type: 'confirm', code: WRONG })).error).toBe('draftChanged');
    await act(rui, { type: 'confirm', code: SECRET });
    expect((await act(eva, { type: 'confirm', code: SECRET })).room!.phase).toBe('fim');
  });
  it('não fica preso à espera de quem se ausentou', async () => {
    const { rui } = await trio();
    await guess(rui, WRONG);
    now += 31_000;
    expect((await sync(rui)).guesses).toHaveLength(1);
  });
  it('passa a chave ao seguinte se quem escolhe sair a meio', async () => {
    const { ana, rui } = await trio();
    await act(ana, { type: 'leave' });
    expect(await sync(rui)).toMatchObject({ phase: 'escolher', setterId: rui.id, hostId: rui.id, secret: null });
  });
  it('mantém a ordem se quem escolheu sair no fim', async () => {
    const { ana, rui, eva } = await trio();
    await act(rui, { type: 'draft', draft: SECRET });
    await act(rui, { type: 'confirm', code: SECRET });
    await act(eva, { type: 'confirm', code: SECRET });
    await act(ana, { type: 'leave' });
    await act(eva, { type: 'start' });
    expect((await sync(eva)).setterId).toBe(rui.id);
  });
});
