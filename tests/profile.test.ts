import { beforeEach, describe, expect, it } from 'vitest';
import { handle } from '../server/handler.js';
import { memoryStore, type Store } from '../server/store.js';
import type { Color } from '../shared/game.js';
import { dailyStreak, formatKey, newKey, parseKey } from '../shared/profile.js';
import type { ApiError, ApiOk } from '../shared/protocol.js';

const [ANA, RUI, EVA] = ['AAAABBBBCCCC', 'DDDDEEEEFFFF', 'GGGGHHHHJJJJ'];
let store: Store;
let now: number;
beforeEach(() => {
  store = memoryStore();
  now = Date.parse('2027-03-10T12:00:00Z');
});
const call = async (body: unknown) => (await handle(store, body, now)).body as ApiOk & ApiError;
const profile = async (key: string) => (await call({ type: 'profile', key })).profile;

/** Uma sala com estas pessoas; `play` joga uma partida com as tentativas de cada uma, por ordem. */
async function table(game: 'mesma' | 'corrida', people: [name: string, key?: string][], bestOf: 0 | 3 = 0) {
  const first = await call({ type: 'create', name: people[0]![0], key: people[0]![1] });
  const room = first.room!.code;
  const tokens = [first.token!];
  for (const [name, key] of people.slice(1)) tokens.push((await call({ type: 'join', code: room, name, key })).token!);
  const act = (i: number, action: object) => call({ ...action, room, token: tokens[i] });
  await act(0, { type: 'options', options: { game, bestOf } });
  return {
    act,
    play: async (tries: number[]) => {
      await act(0, { type: 'start' });
      const { secret } = JSON.parse((await store.get(`sala:${room}`))!) as { secret: Color[] };
      const wrong: Color[] = secret.join() === 'azul,azul,verde,verde' ? ['rosa', 'rosa', 'verde', 'verde'] : ['azul', 'azul', 'verde', 'verde'];
      for (const [i, n] of tries.entries()) {
        for (let k = 1; k <= n; k++) {
          const code = k === n ? secret : wrong;
          await act(i, { type: 'draft', draft: code });
          await act(i, { type: 'confirm', code });
        }
      }
    },
  };
}

describe('código pessoal', () => {
  it('aceita-se escrito de qualquer maneira', () => {
    const key = newKey();
    expect(parseKey(key)).toBe(key);
    expect(parseKey(` ${formatKey(key).toLowerCase()} `)).toBe(key);
    expect(formatKey('AAAABBBBCCCC')).toBe('AAAA-BBBB-CCCC');
    for (const bad of ['', 'AAAA', 'AAAABBBBCCC0', 12, null, 'A'.repeat(99)]) expect(parseKey(bad)).toBeNull();
  });
});

describe('histórico', () => {
  it('soma rondas e campeonatos dos dois lados e sobrevive à sala', async () => {
    const t = await table('mesma', [['Ana', ANA], ['Rui', RUI]], 3);
    await t.play([1, 2]);
    await t.play([2, 2]);
    await t.play([1, 3]);
    await t.act(0, { type: 'leave' });
    await t.act(1, { type: 'leave' });
    expect((await profile(ANA!))!.rivals).toMatchObject([{ name: 'Rui', won: 2, lost: 0, tied: 1, titles: 1, lostTitles: 0 }]);
    expect((await profile(RUI!))!.rivals).toMatchObject([{ name: 'Ana', won: 0, lost: 2, tied: 1, titles: 0, lostTitles: 1 }]);

    // Noutra sala, e com outro nome, continua a ser a mesma pessoa.
    await (await table('mesma', [['Rita', RUI], ['Ana', ANA]])).play([1, 2]);
    expect((await profile(ANA!))!.rivals).toMatchObject([{ name: 'Rita', won: 2, lost: 1, tied: 1 }]);
  });
  it('com três compara cada par; na corrida os que perderam não têm resultado entre si', async () => {
    await (await table('mesma', [['Ana', ANA], ['Rui', RUI], ['Eva', EVA]])).play([1, 2, 3]);
    const rui = (await profile(RUI!))!.rivals;
    expect(rui.find((r) => r.name === 'Ana')).toMatchObject({ won: 0, lost: 1 });
    expect(rui.find((r) => r.name === 'Eva')).toMatchObject({ won: 1, lost: 0 });

    await call({ type: 'forget', key: RUI });
    expect(await profile(RUI!)).toBeNull();
    await (await table('corrida', [['Ana', ANA], ['Rui', RUI], ['Eva', EVA]])).play([1]);
    expect((await profile(RUI!))!.rivals).toMatchObject([{ name: 'Ana', lost: 1 }]);
  });
  it('quem joga sem código não deixa rasto, e nunca se mostra o código', async () => {
    const t = await table('mesma', [['Ana', ANA], ['Zé']]);
    await t.play([1, 2]);
    expect(await profile(ANA!)).toBeNull();
    const view = await t.act(1, { type: 'sync' });
    expect(JSON.stringify(view)).not.toContain(ANA);
    expect(view.room!.players.map((p) => p.profile)).toEqual([expect.stringMatching(/^[0-9a-f]{20}$/), null]);
    expect((await call({ type: 'profile', key: 'curto' })).error).toBe('badKey');
  });
  it('uma ronda acabada por dois pedidos ao mesmo tempo conta uma vez', async () => {
    const t = await table('mesma', [['Ana', ANA], ['Rui', RUI]]);
    await t.play([1]);
    now += 130_000;
    await Promise.all([t.act(0, { type: 'sync' }), t.act(0, { type: 'sync' }), t.act(0, { type: 'sync' })]);
    expect((await profile(ANA!))!.rivals).toMatchObject([{ won: 1, lost: 0, tied: 0 }]);
  });
});

describe('série do desafio', () => {
  it('guarda o primeiro resultado do dia', async () => {
    for (const wrongFirst of [false, true]) {
      const { room, token } = await call({ type: 'daily', key: ANA });
      const secret = JSON.parse((await store.get('diario:2027-03-10'))!) as Color[];
      const wrong: Color[] = secret[0] === 'azul' ? ['rosa', 'rosa', 'verde', 'verde'] : ['azul', 'azul', 'verde', 'verde'];
      for (const code of wrongFirst ? [wrong, secret] : [secret]) {
        await call({ type: 'draft', draft: code, room: room!.code, token });
        await call({ type: 'confirm', code, room: room!.code, token });
      }
    }
    expect((await profile(ANA!))!.days).toEqual({ '2027-03-10': 1 });
  });
  it('conta dias seguidos; hoje por jogar não a quebra, falhar quebra', () => {
    const days = { '2027-02-27': 4, '2027-02-28': 5, '2027-03-01': 3, '2027-03-03': 6, '2027-03-04': 2 };
    expect(dailyStreak(days, '2027-03-05')).toEqual({ current: 2, best: 3 });
    expect(dailyStreak({ ...days, '2027-03-05': 7 }, '2027-03-05')).toEqual({ current: 3, best: 3 });
    expect(dailyStreak({ ...days, '2027-03-05': null }, '2027-03-05').current).toBe(0);
    expect(dailyStreak(days, '2027-03-06').current).toBe(0);
    expect(dailyStreak({}, '2027-03-05')).toEqual({ current: 0, best: 0 });
  });
});
