import path from 'node:path';

export interface ServerConfig {
  port: number;
  rootDir: string;
  gameDir: string;
  dataDir: string;
  dbFile: string;
  githubRepo: string;
  githubBranch: string;
  enableAutoUpdate: boolean;
  enableTunnelWatcher: boolean;
  broadcastIntervalMs: number;
}

export function loadConfig(baseDir: string = process.cwd()): ServerConfig {
  const dataDir = path.join(baseDir, 'dados');
  return {
    port: Number(process.env.PORT) || 8080,
    rootDir: baseDir,
    gameDir: path.join(baseDir, 'jogo'),
    dataDir,
    dbFile: path.join(dataDir, 'banco.json'),
    githubRepo: process.env.GITHUB_REPO || 'BielRj-rj/masmorra',
    githubBranch: process.env.GITHUB_BRANCH || 'main',
    enableAutoUpdate: process.env.DISABLE_AUTO_UPDATE !== '1',
    enableTunnelWatcher: process.env.DISABLE_TUNNEL_WATCHER !== '1',
    broadcastIntervalMs: 166, // 6 Hz snapshot broadcast (Phase 3 upgrades this to 20-30 Hz)
  };
}
