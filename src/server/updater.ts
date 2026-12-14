import crypto from 'node:crypto';
import fs from 'node:fs';
import https from 'node:https';
import path from 'node:path';
import type { ServerConfig } from './config';

interface GitTreeEntry {
  path: string;
  type: string;
  sha: string;
}

export function calculateClientVersion(gameDir: string): string {
  try {
    const content = fs.readFileSync(path.join(gameDir, 'index.html'));
    return crypto.createHash('sha1').update(content).digest('hex').slice(0, 12);
  } catch {
    return '';
  }
}

function readGithubToken(rootDir: string): string {
  const tokenFile = path.join(rootDir, 'token-github.txt');
  for (const candidate of [tokenFile, tokenFile + '.txt']) {
    try {
      const value = fs.readFileSync(candidate, 'utf8').replace(/^\uFEFF/, '').trim();
      if (value) return value;
    } catch {
      // File does not exist.
    }
  }
  return '';
}

function githubGet(url: string, token: string, raw: boolean): Promise<Buffer | Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const headers: Record<string, string> = {
      'User-Agent': 'masmorra-servidor',
      Accept: raw ? 'application/vnd.github.raw' : 'application/vnd.github+json',
    };
    if (token) headers.Authorization = `Bearer ${token}`;

    https
      .get(url, { headers }, (res) => {
        if (
          res.statusCode &&
          res.statusCode >= 300 &&
          res.statusCode < 400 &&
          res.headers.location
        ) {
          res.resume();
          githubGet(res.headers.location, token, raw).then(resolve, reject);
          return;
        }
        const chunks: Buffer[] = [];
        res.on('data', (c: Buffer) => chunks.push(c));
        res.on('end', () => {
          const buf = Buffer.concat(chunks);
          if (res.statusCode !== 200) {
            return reject(new Error(`GitHub ${res.statusCode}`));
          }
          resolve(raw ? buf : (JSON.parse(buf.toString('utf8')) as Record<string, unknown>));
        });
      })
      .on('error', reject);
  });
}

function gitBlobSha(buf: Buffer): string {
  return crypto
    .createHash('sha1')
    .update(Buffer.concat([Buffer.from(`blob ${buf.length}\0`), buf]))
    .digest('hex');
}

export function startAutoUpdater(
  config: ServerConfig,
  onClientUpdated: (newVersion: string) => void,
): () => void {
  let lastTree = '';
  let updating = false;
  let warned = false;

  async function checkUpdate(first: boolean): Promise<void> {
    if (updating) return;
    updating = true;
    const token = readGithubToken(config.rootDir);

    try {
      const commit = (await githubGet(
        `https://api.github.com/repos/${config.githubRepo}/commits/${config.githubBranch}`,
        token,
        false,
      )) as { commit: { tree: { sha: string } } };

      const treeSha = commit.commit.tree.sha;
      if (treeSha === lastTree) return;

      const treeResp = (await githubGet(
        `https://api.github.com/repos/${config.githubRepo}/git/trees/${treeSha}?recursive=1`,
        token,
        false,
      )) as { tree: GitTreeEntry[] };

      let updatedCount = 0;
      let serverChanged = false;

      for (const entry of treeResp.tree) {
        if (entry.type !== 'blob') continue;
        const isManagedFile =
          entry.path.startsWith('jogo/') ||
          entry.path === 'server.js' ||
          entry.path === 'iniciar.bat' ||
          entry.path === 'LEIA-ME.txt';
        if (!isManagedFile) continue;

        const localPath = path.join(config.rootDir, entry.path);
        let current: Buffer | null = null;
        try {
          current = fs.readFileSync(localPath);
        } catch {
          // New file.
        }
        if (current && gitBlobSha(current) === entry.sha) continue;

        const data = (await githubGet(
          `https://api.github.com/repos/${config.githubRepo}/git/blobs/${entry.sha}`,
          token,
          true,
        )) as Buffer;

        fs.mkdirSync(path.dirname(localPath), { recursive: true });
        fs.writeFileSync(localPath + '.novo', data);
        fs.renameSync(localPath + '.novo', localPath);
        updatedCount++;
        if (entry.path === 'server.js') serverChanged = true;
      }

      lastTree = treeSha;
      if (updatedCount > 0) {
        const newVer = calculateClientVersion(config.gameDir);
        onClientUpdated(newVer);
        console.log(
          `\n>>> Jogo atualizado pelo GitHub (${updatedCount} arquivo${updatedCount > 1 ? 's' : ''}). Peça pra recarregar a página.`,
        );
      } else if (first) {
        console.log('Jogo já está na versão mais nova.');
      }

      if (serverChanged) {
        console.log('>>> O servidor foi atualizado. Reiniciando...');
        setTimeout(() => process.exit(42), 800);
      }
    } catch (err) {
      if (!warned) {
        warned = true;
        console.log(
          `\n(Não consegui checar atualizações no GitHub: ${(err as Error).message}${
            token ? '' : '. Falta o arquivo token-github.txt — veja o LEIA-ME.'
          })\n`,
        );
      }
    } finally {
      updating = false;
    }
  }

  const initialTimer = setTimeout(() => {
    void checkUpdate(true);
  }, 1500);
  const pollTimer = setInterval(() => {
    void checkUpdate(false);
  }, 3 * 60 * 1000);
  initialTimer.unref?.();
  pollTimer.unref?.();

  return () => {
    clearTimeout(initialTimer);
    clearInterval(pollTimer);
  };
}

/**
 * Latest Cloudflare quick-tunnel URL from `tunel.log`, or null.
 * A log older than this server run is stale (iniciar.bat may be using ngrok now),
 * so its dead URL must never be shown or written to LINK-DO-JOGO.txt.
 */
export function pickTunnelUrl(text: string, logMtimeMs: number, serverStartedMs: number): string | null {
  if (logMtimeMs < serverStartedMs) return null;
  const matches = text.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/g);
  return matches ? matches[matches.length - 1] : null;
}

export function startTunnelWatcher(config: ServerConfig): () => void {
  const tunnelLog = path.join(config.dataDir, 'tunel.log');
  const startedAt = Date.now() - 60_000; // cloudflared is launched just before node starts
  let shownUrl = '';

  const timer = setInterval(() => {
    fs.stat(tunnelLog, (statErr, st) => {
      if (statErr) return;
      fs.readFile(tunnelLog, 'utf8', (err, text) => {
      if (err) return;
      const latest = pickTunnelUrl(text, st.mtimeMs, startedAt);
      if (!latest) return;
      if (latest === shownUrl) return;
      shownUrl = latest;
      fs.writeFileSync(path.join(config.rootDir, 'LINK-DO-JOGO.txt'), latest + '\r\n');
      console.log('\n#############################################');
      console.log('  LINK PRA MANDAR PRA QUEM VAI JOGAR:');
      console.log('  ' + latest);
      console.log('  (também salvo em LINK-DO-JOGO.txt)');
      console.log('#############################################\n');
      });
    });
  }, 2000);
  timer.unref?.();

  return () => clearInterval(timer);
}
