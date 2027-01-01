import { beforeEach, describe, expect, it } from 'vitest';
import { handle } from '../server/handler.js';
import { memoryStore, type Store } from '../server/store.js';
import type { Color } from '../shared/game.js';
import type { Action, ApiError, ApiOk, Options, RoomView } from '../shared/protocol.js';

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
    expect(end.players.map((p) => p.wins)).toEqual([0, 0]);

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
    expect(end.players.map((p) => p.wins)).toEqual([0, 0]);
  });
  it('aplica o modo sem repetidas à chave e às jogadas', async () => {
    const ana = await create('Ana');
    const rui = await join(ana.code, 'Rui');
    expect((await act(rui, { type: 'options', options: { mode: 'unicas' } })).error).toBeTruthy();
    await act(ana, { type: 'options', options: { mode: 'unicas' } });
    await act(ana, { type: 'start' });
    expect((await act(ana, { type: 'secret', code: ['azul', 'azul', 'rosa', 'verde'] })).error).toBeTruthy();
    await act(ana, { type: 'secret', code: SECRET });
    expect((await act(rui, { type: 'draft', draft: ['azul', 'azul', null, null] })).error).toBeTruthy();
    expect((await act(ana, { type: 'options', options: { mode: 'pares' } })).error).toBe('betweenGames');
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
    await act(me, { type: 'options', options: { mode: 'unicas' } });
    const started = (await act(me, { type: 'start' })).room!;
    expect(started).toMatchObject({ game: 'solo', phase: 'adivinhar', setterId: null, secret: null, round: 1 });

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

const secretOf = async (s: Seat) => (JSON.parse((await store.get(`sala:${s.code}`))!) as { secret: Color[] }).secret;
/** Uma jogada válida que de certeza não é a chave. */
const notThe = (secret: Color[]): Color[] => (secret.join() === WRONG.join() ? SECRET : WRONG);

describe('desafio do dia', () => {
  it('a chave é a mesma para todos no mesmo dia e só se joga uma vez por sala', async () => {
    now = Date.parse('2027-03-10T12:00:00Z');
    const a = toSeat(await call({ type: 'daily' }));
    const b = toSeat(await call({ type: 'daily' }));
    expect(await sync(a)).toMatchObject({ game: 'diario', day: '2027-03-10', phase: 'adivinhar', secret: null });
    const secret = await secretOf(a);
    expect(await secretOf(b)).toEqual(secret);
    expect((await guess(a, secret)).room).toMatchObject({ phase: 'fim', winners: [a.id] });
    await act(a, { type: 'start' });
    expect((await sync(a)).phase).toBe('fim');
    expect((await act(a, { type: 'options', options: { mode: 'unicas' } })).error).toBe('betweenGames');

    now = Date.parse('2027-03-11T12:00:00Z');
    expect((await sync(toSeat(await call({ type: 'daily' })))).day).toBe('2027-03-11');
  });
});

describe('corrida', () => {
  async function race() {
    const ana = await create('Ana');
    const rui = await join(ana.code, 'Rui');
    await act(ana, { type: 'options', options: { game: 'corrida' } });
    await act(ana, { type: 'start' });
    return { ana, rui, secret: await secretOf(ana) };
  }
  it('cada um joga no seu tabuleiro e não vê as cores do outro', async () => {
    const { ana, rui, secret } = await race();
    await guess(ana, notThe(secret));
    const view = await sync(rui);
    expect(view).toMatchObject({ phase: 'adivinhar', secret: null, guesses: [] });
    expect(view.rivals).toHaveLength(1);
    expect(view.rivals[0]!.clues).toHaveLength(1);
    expect(view.rivals[0]).not.toHaveProperty('clues.0.code');
  });
  it('ganha só o primeiro a acertar', async () => {
    const { ana, rui, secret } = await race();
    await act(ana, { type: 'draft', draft: secret });
    expect((await guess(rui, secret)).room).toMatchObject({ phase: 'fim', winners: [rui.id] });
    expect((await act(ana, { type: 'confirm', code: secret })).error).toBe('notYourTurn');
    expect((await sync(ana)).players.map((p) => p.wins)).toEqual([0, 1]);
  });
  it('quem esgota as tentativas espera; se ninguém acertar, ninguém ganha', async () => {
    const { ana, rui, secret } = await race();
    for (let i = 0; i < 12; i++) await guess(ana, notThe(secret));
    expect((await sync(ana)).phase).toBe('adivinhar');
    expect((await act(ana, { type: 'draft', draft: secret })).error).toBe('notYourTurn');
    for (let i = 0; i < 12; i++) await guess(rui, notThe(secret));
    expect(await sync(ana)).toMatchObject({ phase: 'fim', result: 'resistiu', winners: [] });
  });
  it('o jogo fica fixo depois da primeira partida; as outras regras não', async () => {
    const { ana, rui, secret } = await race();
    await guess(rui, secret);
    expect((await act(ana, { type: 'options', options: { game: 'mesma' } })).error).toBe('gameFixed');
    expect((await act(ana, { type: 'options', options: { game: 'corrida', mode: 'unicas' } })).room).toMatchObject({ game: 'corrida', mode: 'unicas' });
  });
});

describe('rondas', () => {
  /** Joga um jogo: `setter` esconde, `team` falha até acertar à tentativa `tries` (null: nunca). */
  async function game(setter: Seat, team: Seat[], tries: number | null) {
    await act(setter, { type: 'start' });
    await act(setter, { type: 'secret', code: SECRET });
    for (let n = 1; n <= (tries ?? 12); n++) {
      const code = n === tries ? SECRET : WRONG;
      await act(team[0]!, { type: 'draft', draft: code });
      for (const p of team) await act(p, { type: 'confirm', code });
    }
  }
  const points = async (s: Seat) => (await sync(s)).players.map((p) => p.wins);

  it('ganha a ronda quem descobre em menos tentativas', async () => {
    const ana = await create('Ana');
    const rui = await join(ana.code, 'Rui');
    await game(ana, [rui], 5);
    expect(await points(ana)).toEqual([0, 0]);
    expect((await sync(ana)).rounds).toEqual([
      { number: 1, winners: null, scores: [{ id: ana.id, name: 'Ana', tries: [], time: 0 }, { id: rui.id, name: 'Rui', tries: [5], time: 0 }] },
    ]);
    await game(rui, [ana], 3);
    expect((await sync(ana)).rounds[0]).toMatchObject({ winners: [ana.id], scores: [{ tries: [3] }, { tries: [5] }] });
    expect(await points(ana)).toEqual([1, 0]);

    // Empate: ninguém pontua. Não descobrir perde para quem descobriu à última.
    await game(ana, [rui], 4);
    await game(rui, [ana], 4);
    expect((await sync(ana)).rounds[1]).toMatchObject({ number: 2, winners: [] });
    await game(ana, [rui], 12);
    await game(rui, [ana], null);
    expect((await sync(ana)).rounds[2]).toMatchObject({ winners: [rui.id], scores: [{ tries: [null] }, { tries: [12] }] });
    expect(await points(ana)).toEqual([1, 1]);
  });
  it('com três, a ronda acaba quando todos esconderam uma chave', async () => {
    const ana = await create('Ana');
    const rui = await join(ana.code, 'Rui');
    const eva = await join(ana.code, 'Eva');
    await game(ana, [rui, eva], 2);
    await game(rui, [ana, eva], 4);
    expect((await sync(ana)).rounds[0]!.winners).toBeNull();
    await game(eva, [ana, rui], 6);
    // Ana 4+6, Rui 2+6, Eva 2+4.
    expect((await sync(ana)).rounds[0]).toMatchObject({ winners: [eva.id], scores: [{ tries: [4, 6] }, { tries: [2, 6] }, { tries: [2, 4] }] });
  });
  it('quem entra a meio não estraga a ronda; quem sai anula-a', async () => {
    const ana = await create('Ana');
    const rui = await join(ana.code, 'Rui');
    await game(ana, [rui], 2);
    const eva = await join(ana.code, 'Eva');
    await game(rui, [ana, eva], 3);
    expect((await sync(ana)).rounds).toMatchObject([{ winners: [rui.id], scores: [{ tries: [3] }, { tries: [2] }] }]);
    await game(eva, [ana, rui], 3);
    await act(rui, { type: 'leave' });
    expect((await sync(ana)).rounds).toHaveLength(1);
  });
  it('cada corrida é uma ronda', async () => {
    const ana = await create('Ana');
    const rui = await join(ana.code, 'Rui');
    await act(ana, { type: 'options', options: { game: 'corrida' } });
    await act(ana, { type: 'start' });
    await guess(rui, await secretOf(ana));
    expect((await sync(ana)).rounds).toMatchObject([{ number: 1, winners: [rui.id], scores: [{ tries: [null] }, { tries: [1] }] }]);
  });
});

describe('mesma chave, desempate e campeonato', () => {
  async function same(options: Partial<Options> = {}) {
    const ana = await create('Ana');
    const rui = await join(ana.code, 'Rui');
    await act(ana, { type: 'options', options: { game: 'mesma', ...options } });
    const begin = async () => {
      await act(ana, { type: 'start' });
      await sync(rui);
      return secretOf(ana);
    };
    return { ana, rui, begin };
  }
  const points = async (s: Seat) => (await sync(s)).players.map((p) => p.wins);

  it('todos jogam até ao fim e ganha quem gastou menos tentativas, mesmo sendo mais lento', async () => {
    const { ana, rui, begin } = await same();
    const secret = await begin();
    await guess(ana, notThe(secret));
    now += 5000;
    const waiting = (await guess(ana, secret)).room!;
    expect(waiting).toMatchObject({ phase: 'adivinhar', secret: null, elapsed: 5000 });
    expect((await act(ana, { type: 'draft', draft: secret })).error).toBe('notYourTurn');
    now += 60_000;
    const end = (await guess(rui, secret)).room!;
    expect(end).toMatchObject({ phase: 'fim', result: 'acertaram', winners: [rui.id] });
    expect(end.rounds).toMatchObject([{ winners: [rui.id], scores: [{ tries: [2], time: 5 }, { tries: [1], time: 65 }] }]);
  });
  it('com as mesmas tentativas ganha o mais rápido; no mesmo segundo, empatam', async () => {
    const { ana, rui, begin } = await same();
    let secret = await begin();
    now += 3000;
    await guess(rui, secret);
    now += 3000;
    expect((await guess(ana, secret)).room!.winners).toEqual([rui.id]);
    secret = await begin();
    await guess(rui, secret);
    expect((await guess(ana, secret)).room).toMatchObject({ phase: 'fim', result: 'acertaram', winners: [] });
    expect(await points(ana)).toEqual([0, 1]);
  });
  it('o relógio só arranca quando o tabuleiro aparece a cada um', async () => {
    const { ana, rui } = await same();
    await act(ana, { type: 'start' });
    now += 4000;
    expect((await sync(rui)).elapsed).toBe(0);
    expect((await sync(ana)).elapsed).toBe(4000);
  });
  it('se ninguém descobrir, ninguém pontua, por mais rápido que seja', async () => {
    const { ana, rui, begin } = await same();
    const secret = await begin();
    for (let i = 0; i < 12; i++) await guess(ana, notThe(secret));
    now += 9000;
    for (let i = 0; i < 12; i++) await guess(rui, notThe(secret));
    expect(await sync(ana)).toMatchObject({ phase: 'fim', result: 'resistiu', winners: [] });
  });
  it('espera dois minutos por quem se ausentou', async () => {
    const { ana, begin } = await same();
    await guess(ana, await begin());
    now += 60_000;
    expect((await sync(ana)).phase).toBe('adivinhar');
    now += 61_000;
    expect(await sync(ana)).toMatchObject({ phase: 'fim', winners: [ana.id] });
  });
  it('funciona com a sala cheia', async () => {
    const { ana, rui } = await same();
    const all = [ana, rui];
    for (const n of ['Eva', 'Zé', 'Bia', 'Ivo', 'Lia', 'Gil']) all.push(await join(ana.code, n));
    expect((await call({ type: 'join', code: ana.code, name: 'Nono' })).error).toBe('roomFull');
    await act(ana, { type: 'start' });
    const secret = await secretOf(ana);
    for (const p of all.slice(1)) await guess(p, notThe(secret));
    for (const p of all) await guess(p, secret);
    const end = await sync(ana);
    expect(end).toMatchObject({ phase: 'fim', winners: [ana.id] });
    expect(end.rivals).toHaveLength(7);
  });
  it('em "um esconde" o tempo também desempata', async () => {
    const { ana, rui } = await duel();
    const play = async (setter: Seat, guesser: Seat, ms: number) => {
      await act(setter, { type: 'start' });
      await act(setter, { type: 'secret', code: SECRET });
      await sync(guesser);
      now += ms;
      return guess(guesser, SECRET);
    };
    await play(ana, rui, 8000);
    const end = (await play(rui, ana, 5000)).room!;
    expect(end.rounds).toMatchObject([{ winners: [ana.id], scores: [{ tries: [1], time: 5 }, { tries: [1], time: 8 }] }]);
  });
  it('à melhor de 3 há campeão aos 2 pontos, e o campeonato seguinte começa do zero', async () => {
    const { ana, rui, begin } = await same({ bestOf: 3 });
    const win = async () => {
      const secret = await begin();
      await guess(rui, notThe(secret));
      await guess(rui, secret);
      return (await guess(ana, secret)).room!;
    };
    expect((await win()).champion).toBeNull();
    const end = await win();
    expect(end.champion).toBe(ana.id);
    expect(end.players[0]!.stats).toEqual({ games: 2, solved: 2, tries: 2, best: 1, streak: 2, bestStreak: 2, titles: 1 });
    expect(end.players[1]!.stats).toMatchObject({ tries: 4, best: 2, streak: 0, titles: 0 });
    await begin();
    const next = await sync(ana);
    expect(next).toMatchObject({ champion: null, rounds: [] });
    expect(next.players.map((p) => p.wins)).toEqual([0, 0]);
    expect(next.players[0]!.stats.titles).toBe(1);
  });
  it('escolher um campeonato a meio recomeça os pontos só quando o jogo começa', async () => {
    const { ana, rui, begin } = await same();
    const secret = await begin();
    await guess(rui, notThe(secret));
    await guess(ana, secret);
    await guess(rui, secret);
    await act(ana, { type: 'options', options: { bestOf: 5 } });
    expect(await points(ana)).toEqual([1, 0]);
    await begin();
    expect(await points(ana)).toEqual([0, 0]);
    expect((await act(ana, { type: 'options', options: { bestOf: 4 as 5 } })).error).toBeTruthy();
  });
  it('mudar as cores no fim não altera o jogo que se está a rever', async () => {
    const { ana, rui, begin } = await same();
    const secret = await begin();
    await guess(ana, secret);
    await guess(rui, secret);
    await act(ana, { type: 'options', options: { mode: 'unicas' } });
    expect(await sync(ana)).toMatchObject({ mode: 'unicas', playedMode: 'pares' });
  });
});

describe('tempo por jogada', () => {
  async function timed() {
    const ana = await create('Ana');
    const rui = await join(ana.code, 'Rui');
    await act(ana, { type: 'options', options: { turnSeconds: 30 } });
    await act(ana, { type: 'start' });
    await act(ana, { type: 'secret', code: SECRET });
    return { ana, rui };
  }
  it('incompleta, perde a tentativa; completa, segue como está', async () => {
    const { ana, rui } = await timed();
    expect((await sync(rui)).timeLeft).toBe(30_000);
    await act(rui, { type: 'draft', draft: ['vermelho', null, null, null] });
    now += 30_500;
    expect((await sync(ana)).guesses).toHaveLength(0);
    now += 1000;
    expect(await sync(ana)).toMatchObject({ guesses: [{ missed: true, colors: 0 }], timeLeft: 30_000 });
    await act(rui, { type: 'draft', draft: SECRET });
    now += 32_000;
    expect(await sync(rui)).toMatchObject({ phase: 'fim', winners: [rui.id] });
  });
  it('uma ausência longa custa uma tentativa, não todas', async () => {
    const { rui } = await timed();
    now += 10 * 60_000;
    expect((await sync(rui)).guesses).toHaveLength(1);
  });
  it('recusa tempos inventados', async () => {
    const ana = await create('Ana');
    expect((await act(ana, { type: 'options', options: { turnSeconds: 1 as 30 } })).error).toBe('badRequest');
  });
});

it('uma sala gravada pela versão anterior continua a abrir', async () => {
  const old = {
    code: '123456', rev: 7, mode: 'pares', phase: 'espera', round: 0, setterId: null, secret: null, guesses: [],
    draft: [null, null, null, null], confirms: [], result: null,
    players: [{ id: 'a', token: 't', name: 'Ana', wins: 2, lastSeen: now }],
  };
  await store.replace('sala:123456', null, JSON.stringify(old));
  expect(await sync({ code: '123456', token: 't', id: 'a' })).toMatchObject({ game: 'chave', turnSeconds: 0, rivals: [] });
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

describe('reações', () => {
  it('chegam a todos, uma por segundo, e desaparecem', async () => {
    const { ana, rui } = await duel();
    await act(rui, { type: 'react', reaction: 'fogo' });
    await act(rui, { type: 'react', reaction: 'riso' });
    expect((await sync(ana)).reactions).toEqual([{ n: 1, playerId: rui.id, reaction: 'fogo' }]);
    now += 1000;
    await act(rui, { type: 'react', reaction: 'riso' });
    expect((await sync(ana)).reactions.map((r) => r.n)).toEqual([1, 2]);
    now += 11_000;
    expect((await sync(ana)).reactions).toEqual([]);
    await act(ana, { type: 'react', reaction: 'choro' });
    expect((await sync(rui)).reactions.map((r) => r.n)).toEqual([3]);
    expect((await act(ana, { type: 'react', reaction: 'toString' as 'riso' })).error).toBe('badRequest');
  });
});
