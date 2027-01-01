import { execFileSync, spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { redisStore, storeFromEnv, type Store } from '../server/store.js';

const PORT = '6399';
const hasRedis = spawnSync('redis-server', ['--version']).status === 0;
const cli = (...args: string[]) => execFileSync('redis-cli', ['-p', PORT, '--json', ...args], { encoding: 'utf8' });

// Corre o script Lua num Redis verdadeiro, com o REST da Upstash imitado por cima.
describe.skipIf(!hasRedis)('redisStore', () => {
  let server: ChildProcess;
  let store: Store;
  beforeAll(async () => {
    server = spawn('redis-server', ['--port', PORT, '--save', '', '--appendonly', 'no'], { stdio: 'ignore' });
    await vi.waitFor(() => expect(spawnSync('redis-cli', ['-p', PORT, 'ping']).stdout.toString().trim()).toBe('PONG'), 5000);
    store = redisStore('http://redis.test', 'segredo', async (_url, init) => {
      const args = JSON.parse(String(init?.body)) as string[];
      return Response.json({ result: JSON.parse(cli(...args)) });
    });
  });
  afterAll(() => void server?.kill());

  it('cria, substitui e recusa valores desatualizados', async () => {
    expect(await store.get('sala:1')).toBeNull();
    expect(await store.replace('sala:1', null, '{"n":"Zé"}')).toBe(true);
    expect(await store.replace('sala:1', null, 'outra')).toBe(false);
    expect(await store.replace('sala:1', 'antigo', 'x')).toBe(false);
    expect(await store.replace('sala:1', '{"n":"Zé"}', 'b')).toBe(true);
    expect(await store.get('sala:1')).toBe('b');
    expect(Number(cli('TTL', 'sala:1'))).toBeGreaterThan(86_000);
    expect(await store.replace('sala:1', 'b', null)).toBe(true);
    expect(await store.get('sala:1')).toBeNull();
  });
});

describe('storeFromEnv', () => {
  it('aceita as variáveis da Vercel e da Upstash, e nada sem elas', () => {
    expect(storeFromEnv({})).toBeNull();
    expect(storeFromEnv({ KV_REST_API_URL: 'https://x', KV_REST_API_TOKEN: 't' })).not.toBeNull();
    expect(storeFromEnv({ UPSTASH_REDIS_REST_URL: 'https://x', UPSTASH_REDIS_REST_TOKEN: 't' })).not.toBeNull();
  });
});
