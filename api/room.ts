import { handle } from '../server/handler.js';
import { storeFromEnv } from '../server/store.js';

const store = storeFromEnv(process.env);

export async function POST(request: Request): Promise<Response> {
  const body: unknown = await request.json().catch(() => null);
  const result = await handle(store, body);
  return Response.json(result.body, { status: result.status, headers: { 'Cache-Control': 'no-store' } });
}
