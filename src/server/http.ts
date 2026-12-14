import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import type { ServerConfig } from './config';
import { WsTicketStore } from './crypto';
import type { GameStore } from './db';
import { SlidingWindowRateLimiter } from './rate-limit';
import { handleApiRequest } from './routes';
import { calculateClientVersion } from './updater';
import { RealtimeHub } from './ws';

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.png': 'image/png',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

export interface AppInstance {
  server: http.Server;
  hub: RealtimeHub;
  getVersion: () => string;
  setVersion: (ver: string) => void;
  close: () => Promise<void>;
}

export function createApp(config: ServerConfig, store: GameStore): AppInstance {
  let version = calculateClientVersion(config.gameDir);
  const rateLimiter = new SlidingWindowRateLimiter(20, 60_000);
  const wsTickets = new WsTicketStore(30_000);
  const hub = new RealtimeHub(store, wsTickets, { broadcastIntervalMs: config.broadcastIntervalMs });

  const server = http.createServer((req, res) => {
    const url = new URL(req.url || '/', 'http://localhost');

    if (url.pathname.startsWith('/api/')) {
      void handleApiRequest(req, res, url, {
        store,
        hub,
        rateLimiter,
        wsTickets,
        getVersion: () => version,
      });
      return;
    }

    let reqPath = '/';
    try {
      reqPath = decodeURIComponent(url.pathname);
    } catch {
      res.writeHead(400);
      res.end('caminho inválido');
      return;
    }

    if (reqPath === '/') reqPath = '/index.html';
    const safeRelative = path.normalize(reqPath).replace(/^(\.\.[/\\])+/, '');
    const fullPath = path.join(config.gameDir, safeRelative);

    if (!fullPath.startsWith(config.gameDir)) {
      res.writeHead(403);
      res.end();
      return;
    }

    fs.readFile(fullPath, (err, data) => {
      if (err) {
        res.writeHead(404);
        res.end('não encontrado');
        return;
      }
      const ext = path.extname(fullPath).toLowerCase();
      res.writeHead(200, {
        'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
        'Cache-Control': reqPath.endsWith('.html') ? 'no-cache' : 'max-age=3600',
        'X-Content-Type-Options': 'nosniff',
      });
      res.end(data);
    });
  });

  server.on('upgrade', (req, sock) => {
    hub.handleUpgrade(req, sock);
  });

  hub.start();

  return {
    server,
    hub,
    getVersion: () => version,
    setVersion: (ver: string) => {
      version = ver;
    },
    close: () =>
      new Promise<void>((resolve) => {
        hub.stop();
        store.dispose();
        server.close(() => resolve());
      }),
  };
}
