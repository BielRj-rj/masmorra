#!/usr/bin/env node
/**
 * Masmorra Sprite Studio — Servidor local zero-deps (porta 8086).
 * - Serve a interface web em ferramentas-arte/sprite-studio/public/
 * - Proxy seguro para Gemini / Nano Banana API (sem CORS no navegador)
 * - Exporta spritesheets, camadas Paper-Doll, mapas PBR e arquivos .tres direto para client-godot/assets/studio/
 */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../..');
const PUBLIC_DIR = path.join(__dirname, 'public');
const GODOT_ASSETS_DIR = path.join(REPO_ROOT, 'client-godot', 'assets');
const STUDIO_EXPORT_DIR = path.join(GODOT_ASSETS_DIR, 'studio');
const PORT = Number(process.env.STUDIO_PORT || 8086);

// Carrega .env local na raiz do repo (se existir) sem dependências externas
function loadLocalEnv() {
  const envPath = path.join(REPO_ROOT, '.env');
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
    if (!process.env[key]) process.env[key] = val;
  }
}
loadLocalEnv();

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
};

function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(body);
}

function readJsonBody(req, maxBytes = 25 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('Payload muito grande'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'));
      } catch {
        reject(new Error('JSON inválido'));
      }
    });
    req.on('error', reject);
  });
}

function sanitizeSlug(name) {
  return String(name || 'asset')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48) || 'asset';
}

function listStudioPacks() {
  if (!fs.existsSync(STUDIO_EXPORT_DIR)) return [];
  const packs = [];
  for (const ent of fs.readdirSync(STUDIO_EXPORT_DIR, { withFileTypes: true })) {
    if (!ent.isDirectory()) continue;
    const dir = path.join(STUDIO_EXPORT_DIR, ent.name);
    const files = fs.readdirSync(dir).sort();
    const totalBytes = files.reduce((acc, f) => {
      try { return acc + fs.statSync(path.join(dir, f)).size; } catch { return acc; }
    }, 0);
    const previewPng = files.find((f) => f === 'sheet.png' || f === 'albedo.png' || f === 'ground_clean.png' || f.endsWith('.png')) || null;
    packs.push({
      folder: ent.name,
      files,
      totalKB: Math.round(totalBytes / 102.4) / 10,
      hasTres: files.some((f) => f.endsWith('.tres')),
      hasTscn: files.some((f) => f.endsWith('.tscn')),
      previewUrl: previewPng ? `/godot-assets/studio/${encodeURIComponent(ent.name)}/${encodeURIComponent(previewPng)}` : null,
    });
  }
  return packs.sort((a, b) => a.folder.localeCompare(b.folder));
}

function listLibraryPngs() {
  const out = [];
  if (!fs.existsSync(GODOT_ASSETS_DIR)) return out;
  const walk = (dir, rel) => {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, ent.name);
      const r = rel ? `${rel}/${ent.name}` : ent.name;
      if (ent.isDirectory()) walk(full, r);
      else if (/\.(png|jpg|jpeg)$/i.test(ent.name)) out.push(r);
    }
  };
  walk(GODOT_ASSETS_DIR, '');
  return out.sort();
}

async function handleGeminiImage(req, res) {
  const body = await readJsonBody(req);
  const apiKey = String(body.apiKey || process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    return sendJson(res, 400, { error: 'Informe sua GEMINI_API_KEY na barra superior (ou no .env) para gerar com Nano Banana.' });
  }
  const model = String(body.model || 'gemini-2.5-flash-image').replace(/[^a-zA-Z0-9._-]/g, '');
  const prompt = String(body.prompt || '').trim();
  if (!prompt) return sendJson(res, 400, { error: 'Prompt vazio.' });

  const parts = [];
  if (body.referenceBase64) {
    const clean = String(body.referenceBase64).replace(/^data:image\/\w+;base64,/, '');
    const mimeMatch = String(body.referenceBase64).match(/^data:(image\/\w+);base64,/);
    parts.push({ inlineData: { mimeType: mimeMatch ? mimeMatch[1] : 'image/png', data: clean } });
  }
  parts.push({ text: prompt });

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const apiRes = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts }],
      generationConfig: { responseModalities: ['IMAGE', 'TEXT'] },
    }),
  });
  const json = await apiRes.json().catch(() => ({}));
  if (!apiRes.ok) {
    return sendJson(res, apiRes.status, { error: json?.error?.message || `Erro Gemini HTTP ${apiRes.status}` });
  }

  let imageDataUrl = null;
  let text = '';
  for (const cand of json.candidates || []) {
    for (const part of cand?.content?.parts || []) {
      const inline = part.inlineData || part.inline_data;
      if (inline?.data && !imageDataUrl) {
        const mime = inline.mimeType || inline.mime_type || 'image/png';
        imageDataUrl = `data:${mime};base64,${inline.data}`;
      }
      if (part.text) text += part.text + '\n';
    }
  }
  if (!imageDataUrl) {
    return sendJson(res, 502, { error: 'O modelo respondeu sem imagem. Tente outro modelo (ex: gemini-2.5-flash-image) ou ajuste o prompt.', text: text.trim() });
  }
  return sendJson(res, 200, { imageDataUrl, text: text.trim(), model });
}

async function handleGeminiVision(req, res) {
  const body = await readJsonBody(req);
  const apiKey = String(body.apiKey || process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    return sendJson(res, 400, { error: 'Informe sua GEMINI_API_KEY para detecção automática (ou adicione caixas manualmente no modo Offline).' });
  }
  const model = String(body.visionModel || 'gemini-2.5-flash').replace(/[^a-zA-Z0-9._-]/g, '');
  const clean = String(body.imageBase64 || '').replace(/^data:image\/\w+;base64,/, '');
  const mimeMatch = String(body.imageBase64 || '').match(/^data:(image\/\w+);base64,/);
  if (!clean) return sendJson(res, 400, { error: 'Envie uma imagem de cena primeiro.' });

  const prompt = [
    'Detect all distinct game objects/props/characters in this 2D game scene illustration (houses, trees, bridges, chests, lamps, rocks, bushes, characters, monsters).',
    'Return ONLY valid JSON: { "objects": [ { "label": "house_1", "kind": "building|tree|prop|character|monster", "box": [ymin, xmin, ymax, xmax] } ] }',
    'Coordinates must be normalized integers from 0 to 1000. Include up to 16 clearest objects.',
  ].join('\n');

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const apiRes = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ inlineData: { mimeType: mimeMatch ? mimeMatch[1] : 'image/png', data: clean } }, { text: prompt }] }],
      generationConfig: { responseMimeType: 'application/json' },
    }),
  });
  const json = await apiRes.json().catch(() => ({}));
  if (!apiRes.ok) {
    return sendJson(res, apiRes.status, { error: json?.error?.message || `Erro Gemini Vision HTTP ${apiRes.status}` });
  }
  const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
  try {
    const parsed = JSON.parse(rawText);
    return sendJson(res, 200, { objects: Array.isArray(parsed.objects) ? parsed.objects : [] });
  } catch {
    return sendJson(res, 502, { error: 'JSON inesperado da visão', rawText });
  }
}

async function handleExportGodot(req, res) {
  const body = await readJsonBody(req);
  const folder = sanitizeSlug(body.folder || 'sprite_pack');
  const files = Array.isArray(body.files) ? body.files : [];
  if (!files.length) return sendJson(res, 400, { error: 'Nenhum arquivo para exportar.' });

  const targetDir = path.resolve(STUDIO_EXPORT_DIR, folder);
  if (!targetDir.startsWith(STUDIO_EXPORT_DIR + path.sep)) {
    return sendJson(res, 400, { error: 'Caminho inválido.' });
  }
  fs.mkdirSync(targetDir, { recursive: true });

  const written = [];
  for (const f of files) {
    const safeName = path.basename(String(f.name || '')).replace(/[^a-zA-Z0-9._-]/g, '_');
    if (!safeName) continue;
    const outPath = path.join(targetDir, safeName);
    if (f.dataUrl) {
      const b64 = String(f.dataUrl).replace(/^data:[^;]+;base64,/, '');
      fs.writeFileSync(outPath, Buffer.from(b64, 'base64'));
    } else if (typeof f.text === 'string') {
      fs.writeFileSync(outPath, f.text, 'utf8');
    }
    written.push(`res://assets/studio/${folder}/${safeName}`);
  }
  return sendJson(res, 200, { ok: true, dir: targetDir, files: written });
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', `http://localhost:${PORT}`);
    if (url.pathname === '/api/config' && req.method === 'GET') {
      return sendJson(res, 200, {
        hasEnvKey: Boolean(process.env.GEMINI_API_KEY),
        godotStudioDir: STUDIO_EXPORT_DIR,
        defaultModels: ['gemini-2.5-flash-image', 'gemini-3.1-flash-image-preview', 'gemini-2.0-flash-exp-image-generation'],
      });
    }
    if (url.pathname === '/api/library' && req.method === 'GET') {
      return sendJson(res, 200, { files: listLibraryPngs() });
    }
    if (url.pathname === '/api/studio-packs' && req.method === 'GET') {
      return sendJson(res, 200, { packs: listStudioPacks() });
    }
    if (url.pathname === '/api/studio-packs' && req.method === 'DELETE') {
      const folder = sanitizeSlug(url.searchParams.get('folder') || '');
      const targetDir = path.resolve(STUDIO_EXPORT_DIR, folder);
      if (!folder || !targetDir.startsWith(STUDIO_EXPORT_DIR + path.sep) || !fs.existsSync(targetDir)) {
        return sendJson(res, 404, { error: 'Pack não encontrado.' });
      }
      fs.rmSync(targetDir, { recursive: true, force: true });
      return sendJson(res, 200, { ok: true, deleted: folder });
    }
    if (url.pathname === '/api/gemini-image' && req.method === 'POST') {
      return await handleGeminiImage(req, res);
    }
    if (url.pathname === '/api/gemini-vision' && req.method === 'POST') {
      return await handleGeminiVision(req, res);
    }
    if (url.pathname === '/api/export-godot' && req.method === 'POST') {
      return await handleExportGodot(req, res);
    }
    if (url.pathname.startsWith('/godot-assets/') && req.method === 'GET') {
      const rel = decodeURIComponent(url.pathname.slice('/godot-assets/'.length));
      const full = path.resolve(GODOT_ASSETS_DIR, rel);
      if (!full.startsWith(GODOT_ASSETS_DIR + path.sep) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) {
        res.writeHead(404); res.end('Not found'); return;
      }
      const ext = path.extname(full).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(full).pipe(res);
      return;
    }

    // Arquivos estáticos da interface
    const relPath = url.pathname === '/' ? 'index.html' : url.pathname.replace(/^\/+/, '');
    const fullPath = path.resolve(PUBLIC_DIR, relPath);
    if (!fullPath.startsWith(PUBLIC_DIR + path.sep) || !fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
      res.writeHead(404); res.end('Not found'); return;
    }
    const ext = path.extname(fullPath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    fs.createReadStream(fullPath).pipe(res);
  } catch (err) {
    sendJson(res, 500, { error: err instanceof Error ? err.message : String(err) });
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Masmorra Sprite Studio rodando em http://localhost:${PORT}`);
});
