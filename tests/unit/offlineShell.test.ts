import { runInNewContext } from 'node:vm';
import { build } from 'vite';
import { describe, expect, it } from 'vitest';

describe('production offline shell', () => {
  it('prepares the lazy reader and dialogs for offline use without loading them on the home page', async () => {
    // Build in memory only. No dev server, library access or writes to dist.
    const result = await build({ configFile: 'vite.config.ts', logLevel: 'silent', build: { write: false } });
    if (Array.isArray(result) || !('output' in result)) throw new Error('Expected one production bundle');
    const files = result.output.map((file) => '/' + file.fileName);
    const worker = result.output.find((file) => file.fileName === 'sw.js');
    const html = result.output.find((file) => file.fileName === 'index.html');
    if (worker?.type !== 'asset' || html?.type !== 'asset') throw new Error('Missing offline shell');
    for (const name of ['PanelsTab', 'CompareTab', 'OriginalTab', 'ExportDialog', 'ProjectDialog']) {
      const chunk = files.find((file) => file.startsWith('/assets/' + name + '-'));
      expect(chunk).toBeDefined();
      expect(String(html.source)).not.toContain(chunk);
    }

    const origin = 'http://localhost';
    const handlers: Record<string, (event: object) => void> = {};
    const urls: string[] = [];
    const cache = {
      addAll(requests: (Request | string)[]) {
        for (const request of requests) {
          urls.push(new URL(typeof request === 'string' ? request : request.url, origin).pathname);
        }
      },
    };
    runInNewContext(String(worker.source), {
      self: {
        location: { origin },
        addEventListener(name: string, handler: (event: object) => void) {
          handlers[name] = handler;
        },
      },
      URL,
      Request: class extends Request {
        constructor(file: string, init: RequestInit) {
          super(new URL(file, origin), init);
        }
      },
      caches: { open: async () => cache },
    });
    await new Promise<void>((resolve) => handlers.install({ waitUntil: resolve }));
    expect(urls).toContain('/index.html');
    expect(urls.filter((file) => /\.(js|css)$/.test(file)).sort()).toEqual(
      files.filter((file) => file.startsWith('/assets/') && /\.(js|css)$/.test(file)).sort(),
    );
    for (const path of ['/api/library', '/raw/volume/1.png', '/thumb/1']) {
      // The worker must leave live library requests to the server.
      handlers.fetch({
        request: new Request(new URL(path, origin)),
        respondWith: () => {
          throw new Error(path);
        },
      });
    }
  });
});
