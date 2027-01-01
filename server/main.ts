/** O servidor do container: entrega a app já compilada e responde em /api/room. */
import { readFileSync, readdirSync } from 'node:fs';
import { createServer, type IncomingMessage } from 'node:http';
import { extname, join, relative } from 'node:path';
import { handle } from './handler.js';
import { memoryStore, storeFromEnv } from './store.js';

const PORT = Number(process.env.PORT ?? 80);
const ROOT = process.env.STATIC_DIR ?? 'dist';
const MAX_BODY = 10_000;

// Na Vercel há várias instâncias que adormecem: sem Redis as salas perdiam-se, por isso mais vale avisar.
const store = storeFromEnv(process.env) ?? (process.env.VERCEL ? null : memoryStore());

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css',
  '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.webmanifest': 'application/manifest+json',
};

/** Tudo em memória ao arrancar: são poucos ficheiros, e nenhum pedido chega ao disco. */
const files = new Map(
  readdirSync(ROOT, { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile())
    .map((f) => {
      const path = join(f.parentPath, f.name);
      return [`/${relative(ROOT, path)}`, { body: readFileSync(path), type: TYPES[extname(path)] ?? 'application/octet-stream' }];
    }),
);

async function readJson(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req as AsyncIterable<Buffer>) {
    size += chunk.length;
    if (size > MAX_BODY) return null;
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString());
  } catch {
    return null;
  }
}

const server = createServer(async (req, res) => {
  const path = (req.url ?? '/').split('?')[0]!;
  try {
    if (path === '/api/room') {
      if (req.method !== 'POST') return void res.writeHead(405, { Allow: 'POST' }).end();
      const result = await handle(store, await readJson(req));
      return void res
        .writeHead(result.status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
        .end(JSON.stringify(result.body));
    }
    const file = files.get(path === '/' ? '/index.html' : path);
    if (!file) return void res.writeHead(404, { 'Content-Type': 'text/plain' }).end('404');
    res
      .writeHead(200, {
        'Content-Type': file.type,
        'X-Content-Type-Options': 'nosniff',
        // Os ficheiros em /assets têm um hash no nome, por isso nunca mudam.
        'Cache-Control': path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
      })
      .end(req.method === 'HEAD' ? undefined : file.body);
  } catch {
    // Pedido cortado a meio.
    res.destroy();
  }
});

server.listen(PORT, () => console.log(`Mastermind na porta ${PORT}`));
process.on('SIGTERM', () => server.close(() => process.exit(0)));
