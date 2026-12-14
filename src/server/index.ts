import os from 'node:os';
import { loadConfig } from './config';
import { FileGameStore } from './db';
import { createApp } from './http';
import { startAutoUpdater, startTunnelWatcher } from './updater';

const config = loadConfig(process.cwd());
const store = new FileGameStore(config.dbFile);
const app = createApp(config, store);

app.server.listen(config.port, () => {
  const ips: string[] = [];
  for (const list of Object.values(os.networkInterfaces())) {
    for (const addr of list || []) {
      if (addr.family === 'IPv4' && !addr.internal) ips.push(addr.address);
    }
  }
  console.log('\n=============================================');
  console.log('  Servidor do jogo ligado!');
  console.log('  Neste PC:        http://localhost:' + config.port);
  for (const ip of ips) {
    console.log('  Mesma rede Wi-Fi: http://' + ip + ':' + config.port);
  }
  console.log('  Banco de dados:  ' + config.dbFile);
  console.log('=============================================\n');
});

const stopUpdater = config.enableAutoUpdate
  ? startAutoUpdater(config, (newVer) => {
      const oldVer = app.getVersion();
      app.setVersion(newVer);
      if (newVer && newVer !== oldVer) {
        app.hub.broadcastReload(newVer);
      }
    })
  : () => {};

const stopTunnel = config.enableTunnelWatcher ? startTunnelWatcher(config) : () => {};

function shutdown(): void {
  stopUpdater();
  stopTunnel();
  void app.close().finally(() => process.exit(0));
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
