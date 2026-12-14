import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';

const MIME: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.json': 'application/json',
};

/**
 * Serves static LPC sprite assets from jogo/lpc/ during Vite dev without
 * duplicating hundreds of PNGs into src/client/public/.
 */
function serveLpcAssets(): Plugin {
  const lpcRoot = path.resolve(__dirname, 'jogo', 'lpc');
  return {
    name: 'serve-lpc-assets',
    configureServer(server) {
      server.middlewares.use('/lpc', (req, res, next) => {
        const clean = decodeURIComponent((req.url || '/').split('?')[0]);
        const full = path.join(lpcRoot, path.normalize(clean).replace(/^(\.\.[/\\])+/, ''));
        if (!full.startsWith(lpcRoot)) {
          res.statusCode = 403;
          res.end();
          return;
        }
        fs.readFile(full, (err, data) => {
          if (err) return next();
          const ext = path.extname(full).toLowerCase();
          res.setHeader('Content-Type', MIME[ext] || 'application/octet-stream');
          res.end(data);
        });
      });
    },
  };
}

export default defineConfig({
  root: path.resolve(__dirname, 'src/client'),
  base: './',
  publicDir: false,
  plugins: [serveLpcAssets()],
  resolve: {
    alias: {
      '@shared': path.resolve(__dirname, 'src/shared'),
      '@client': path.resolve(__dirname, 'src/client'),
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8080',
        changeOrigin: true,
      },
      '/ws': {
        target: 'ws://127.0.0.1:8080',
        ws: true,
      },
    },
  },
  build: {
    outDir: path.resolve(__dirname, 'jogo'),
    emptyOutDir: false,
    assetsDir: 'assets',
    sourcemap: true,
    target: 'es2022',
  },
});
