import react from '@vitejs/plugin-react';
import type { Connect, Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import { handle } from './server/handler.js';
import { memoryStore } from './server/store.js';

/** Serve /api/room em `dev` e `preview` com as salas em memória: não é preciso Redis para desenvolver. */
function localApi(): Plugin {
  const store = memoryStore();
  const use = (middlewares: Connect.Server) => {
    middlewares.use('/api/room', async (req, res) => {
      const chunks: Buffer[] = [];
      for await (const chunk of req) chunks.push(chunk as Buffer);
      let body: unknown = null;
      try {
        body = JSON.parse(Buffer.concat(chunks).toString());
      } catch {
        // O handler responde a pedidos inválidos.
      }
      const result = await handle(store, body);
      res.writeHead(result.status, { 'Content-Type': 'application/json' }).end(JSON.stringify(result.body));
    });
  };
  return {
    name: 'local-api',
    configureServer: (server) => use(server.middlewares),
    configurePreviewServer: (server) => use(server.middlewares),
  };
}

export default defineConfig({
  plugins: [react(), localApi()],
  test: { include: ['tests/**/*.test.ts'] },
});
