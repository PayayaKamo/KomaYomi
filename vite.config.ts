import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { mangaServer } from './server/plugin.ts';

/** Include lazy imports in the offline shell without making them entry-point dependencies. */
function offlineShell(): Plugin {
  return {
    name: 'komayomi-offline-shell',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      const worker = readFileSync(new URL('./scripts/sw.js', import.meta.url), 'utf8');
      const assets = Object.keys(bundle)
        .filter((file) => /\.(js|css)$/.test(file))
        .sort()
        .map((file) => '/' + file);
      const html = bundle['index.html'];
      if (html?.type !== 'asset') this.error('Missing offline entry point');
      const shell = ['/manifest.webmanifest', '/icon.svg', '/icon-192.png', '/icon-512.png', '/icon-maskable-512.png'];
      const hash = createHash('sha256').update(worker).update(html.source).update(JSON.stringify(assets));
      for (const file of shell) hash.update(file).update(readFileSync(new URL('./public' + file, import.meta.url)));
      const revision = hash.digest('hex').slice(0, 16);
      shell.push('/index.html');
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: `self.KOMA_SHELL = ${JSON.stringify({ revision, assets, shell })};\n${worker}`,
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), mangaServer(process.cwd()), offlineShell()],
  build: {
    rollupOptions: {
      output: { manualChunks: { react: ['react', 'react-dom'] } },
    },
  },
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: false,
  },
});
