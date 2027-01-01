/** Onde as salas ficam guardadas: Redis na Vercel, memória em desenvolvimento e testes. */

export const TTL_SECONDS = 24 * 60 * 60;

export interface Store {
  get(key: string): Promise<string | null>;
  /** Grava (ou apaga, com null) só se o valor guardado ainda for `expected` (null = ainda não existe). */
  replace(key: string, expected: string | null, value: string | null, ttlSeconds?: number): Promise<boolean>;
}

export function memoryStore(): Store {
  const data = new Map<string, string>();
  return {
    get: async (key) => data.get(key) ?? null,
    replace: async (key, expected, value) => {
      if ((data.get(key) ?? null) !== expected) return false;
      if (value === null) data.delete(key);
      else data.set(key, value);
      return true;
    },
  };
}

/** Comparar e gravar tem de ser atómico, daí o script. */
export const REPLACE_SCRIPT = `
local current = redis.call('GET', KEYS[1])
if ARGV[1] == '' then
  if current then return 0 end
elseif current ~= ARGV[1] then
  return 0
end
if ARGV[2] == '' then
  redis.call('DEL', KEYS[1])
else
  redis.call('SET', KEYS[1], ARGV[2], 'EX', ARGV[3])
end
return 1`;

export function redisStore(url: string, token: string, fetcher: typeof fetch = fetch): Store {
  const command = async (...args: string[]): Promise<unknown> => {
    const response = await fetcher(url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(args),
    });
    const body = (await response.json()) as { result?: unknown; error?: string };
    if (!response.ok || body.error) throw new Error(`Redis: ${body.error ?? response.status}`);
    return body.result;
  };
  return {
    get: async (key) => ((await command('GET', key)) as string | null) ?? null,
    replace: async (key, expected, value, ttlSeconds = TTL_SECONDS) =>
      (await command('EVAL', REPLACE_SCRIPT, '1', key, expected ?? '', value ?? '', String(ttlSeconds))) === 1,
  };
}

/** Aceita os nomes de variáveis da integração da Vercel e os da própria Upstash. */
export function storeFromEnv(env: Record<string, string | undefined>): Store | null {
  const url = env.KV_REST_API_URL ?? env.UPSTASH_REDIS_REST_URL;
  const token = env.KV_REST_API_TOKEN ?? env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? redisStore(url, token) : null;
}
