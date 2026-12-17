// Keeps the Godot client (and the Model Studio) on the host PC up to date with GitHub, like the server's auto-updater does for jogo/.
// Lives next to Godot_v4.8-stable_win64.exe (folder "Godot" inside the server folder) and is run by "Jogar Masmorra.bat".
// Uses the same token-github.txt and ramo.txt as the server. Only files that changed are downloaded (git blob SHA).
// Exit code: 10 = files changed (the .bat re-imports), 0 = already up to date, 1 = could not check (plays what it has).
import crypto from 'node:crypto';
import fs from 'node:fs';
import https from 'node:https';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';

const REPO = 'BielRj-rj/masmorra';
const DEFAULT_BRANCH = 'v3-godot';
// Synced folders, kept with the repo layout under this folder (Model Studio finds client-godot/ two levels up, as in the repo).
const PREFIXES = ['client-godot/', 'ferramentas-arte/model-studio/'];
const here = path.dirname(fileURLToPath(import.meta.url));
const serverDir = path.dirname(here);
const target = path.join(here, 'client-godot');
const versionFile = path.join(here, '.versao-github');
const manifestFile = path.join(here, '.arquivos-github.json');
// Folder the client was first unpacked to by hand; copied once so the first update downloads only the differences.
const firstUnpack = path.join(here, 'masmorra-godot-atual', 'masmorra-godot-atual', 'client-godot');

function readText(file) {
  try {
    return fs.readFileSync(file, 'utf8').replace(/^﻿/, '').trim();
  } catch {
    return '';
  }
}

function githubGet(url, token, raw) {
  return new Promise((resolve, reject) => {
    const headers = {
      'User-Agent': 'masmorra-godot-updater',
      Accept: raw ? 'application/vnd.github.raw' : 'application/vnd.github+json',
    };
    if (token) headers.Authorization = `Bearer ${token}`;
    https
      .get(url, { headers, timeout: 60000 }, (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          res.resume();
          githubGet(res.headers.location, token, raw).then(resolve, reject);
          return;
        }
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          const buf = Buffer.concat(chunks);
          if (res.statusCode !== 200) return reject(new Error(`GitHub ${res.statusCode}`));
          resolve(raw ? buf : JSON.parse(buf.toString('utf8')));
        });
      })
      .on('timeout', function onTimeout() {
        this.destroy(new Error('tempo esgotado'));
      })
      .on('error', reject);
  });
}

function gitBlobSha(buf) {
  return crypto.createHash('sha1').update(Buffer.concat([Buffer.from(`blob ${buf.length}\0`), buf])).digest('hex');
}

const THREE_VERSION = '0.160.0'; // same as package.json of the repo
const threeDir = path.join(here, 'node_modules', 'three');

/** Model Studio's 3D viewer serves node_modules/three; fetch it once from the npm registry (build/ and examples/jsm/). */
async function ensureThree() {
  if (fs.existsSync(path.join(threeDir, 'build', 'three.module.js'))) return;
  console.log('Baixando o visualizador 3D do Model Studio (só na primeira vez)...');
  const tgz = await githubGet(`https://registry.npmjs.org/three/-/three-${THREE_VERSION}.tgz`, '', true);
  const tar = zlib.gunzipSync(tgz);
  for (let off = 0; off + 512 <= tar.length; ) {
    const name = tar.subarray(off, off + 100).toString('utf8').replace(/\0.*$/s, '');
    if (!name) break;
    const size = parseInt(tar.subarray(off + 124, off + 136).toString('utf8').replace(/\0.*$/s, '').trim() || '0', 8);
    const type = String.fromCharCode(tar[off + 156]);
    const prefix = tar.subarray(off + 345, off + 500).toString('utf8').replace(/\0.*$/s, '');
    const full = (prefix ? prefix + '/' : '') + name;
    const rel = full.replace(/^package\//, '');
    if ((type === '0' || type === '\0') && (rel.startsWith('build/') || rel.startsWith('examples/jsm/') || rel === 'package.json' || rel === 'LICENSE')) {
      const out = path.join(threeDir, ...rel.split('/'));
      fs.mkdirSync(path.dirname(out), { recursive: true });
      fs.writeFileSync(out, tar.subarray(off + 512, off + 512 + size));
    }
    off += 512 + Math.ceil(size / 512) * 512;
  }
}

async function main() {
  const token = readText(path.join(serverDir, 'token-github.txt'));
  const branch = readText(path.join(serverDir, 'ramo.txt')) || DEFAULT_BRANCH;

  if (!fs.existsSync(target) && fs.existsSync(firstUnpack)) {
    console.log('Copiando o jogo que já estava no PC (só na primeira vez)...');
    fs.cpSync(firstUnpack, target, { recursive: true });
  }

  try {
    await ensureThree();
  } catch (err) {
    console.log(`(Visualizador 3D do Model Studio não baixou: ${err.message})`);
  }

  console.log(`Procurando atualização do jogo (ramo ${branch})...`);
  const commit = await githubGet(`https://api.github.com/repos/${REPO}/commits/${encodeURIComponent(branch)}`, token, false);
  const treeSha = commit.commit.tree.sha;
  if (readText(versionFile) === treeSha && fs.existsSync(path.join(target, 'project.godot'))) {
    console.log('O jogo já está na versão mais nova.');
    return 0;
  }

  const tree = await githubGet(`https://api.github.com/repos/${REPO}/git/trees/${treeSha}?recursive=1`, token, false);
  if (tree.truncated) throw new Error('lista de arquivos do GitHub veio incompleta');
  const entries = tree.tree.filter((e) => e.type === 'blob' && PREFIXES.some((p) => e.path.startsWith(p)));
  if (entries.length === 0) throw new Error(`o ramo ${branch} não tem a pasta client-godot`);

  let changed = 0;
  for (const entry of entries) {
    const local = path.join(here, ...entry.path.split('/'));
    let current = null;
    try {
      current = fs.readFileSync(local);
    } catch {
      // New file.
    }
    if (current && gitBlobSha(current) === entry.sha) continue;
    const data = await githubGet(`https://api.github.com/repos/${REPO}/git/blobs/${entry.sha}`, token, true);
    fs.mkdirSync(path.dirname(local), { recursive: true });
    fs.writeFileSync(local + '.novo', data);
    fs.renameSync(local + '.novo', local);
    changed++;
    if (changed % 25 === 0) console.log(`  ${changed} arquivos baixados...`);
  }

  // Remove files that left the repo, but only ones this updater put there (never the .godot import cache).
  const now = new Set(entries.map((e) => e.path));
  let before = [];
  try {
    before = JSON.parse(fs.readFileSync(manifestFile, 'utf8'));
  } catch {
    // First run.
  }
  for (const rel of before) {
    if (now.has(rel)) continue;
    try {
      fs.unlinkSync(path.join(here, ...rel.split('/')));
      changed++;
    } catch {
      // Already gone.
    }
  }
  fs.writeFileSync(manifestFile, JSON.stringify([...now]));
  fs.writeFileSync(versionFile, treeSha);
  console.log(changed > 0 ? `Jogo atualizado (${changed} arquivos).` : 'O jogo já está na versão mais nova.');
  return changed > 0 ? 10 : 0;
}

main().then(
  (code) => process.exit(code),
  (err) => {
    console.log(`Não deu pra procurar atualização (${err.message}). Abrindo a versão que já está no PC.`);
    process.exit(1);
  },
);
