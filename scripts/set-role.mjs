// Sets an account's role straight in dados/banco.json. This is how the first
// admin is created: there is deliberately no HTTP route to promote yourself.
//
//   npm run set-role -- <name> <player|mod|admin> [--port 8080]
//
// Stop the game server first: it keeps the database in memory and would
// overwrite this change on its next save.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROLES = ['player', 'mod', 'admin'];
const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dbFile = path.join(rootDir, 'dados', 'banco.json');

const args = process.argv.slice(2);
const portFlag = args.indexOf('--port');
const port = portFlag >= 0 ? Number(args[portFlag + 1]) : Number(process.env.PORT) || 8080;
const [rawName, role] = args.filter((_, i) => i !== portFlag && i !== portFlag + 1);
const name = String(rawName ?? '').trim().toLowerCase();

function fail(message) {
  console.error(message);
  process.exit(1);
}

async function serverIsRunning() {
  try {
    const res = await fetch(`http://127.0.0.1:${port}/api/ping`, { signal: AbortSignal.timeout(800) });
    const body = await res.json();
    return body?.game === 'masmorra';
  } catch {
    return false;
  }
}

if (!name || !ROLES.includes(role)) fail('Uso: npm run set-role -- <nome> <player|mod|admin> [--port 8080]');
if (await serverIsRunning()) fail(`O servidor do jogo está rodando na porta ${port}. Desligue-o antes, senão ele apaga a mudança.`);

let db;
try {
  db = JSON.parse(fs.readFileSync(dbFile, 'utf8'));
} catch {
  fail(`Não consegui ler ${dbFile}.`);
}
const user = db.users?.[name];
if (!user) fail(`A conta ${name} não existe.`);

const previous = user.role ?? 'player';
user.role = role;
(db.audit ??= []).push({ at: Date.now(), actor: 'console', action: 'role', target: name, detail: `${previous} → ${role}` });

fs.copyFileSync(dbFile, dbFile + '.bak');
fs.writeFileSync(dbFile + '.tmp', JSON.stringify(db));
fs.renameSync(dbFile + '.tmp', dbFile);
console.log(`${name}: ${previous} → ${role}`);
