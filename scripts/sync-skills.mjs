import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const sourceDir = path.join(root, '.agents', 'skills');
const targetDir = path.join(root, '.claude', 'skills');

// Mirror .agents/skills -> .claude/skills as real files (not symlinks) so Windows
// checkouts without core.symlinks still give Claude Code, Antigravity, Cursor, and Codex
// identical skills out of the box.
fs.rmSync(targetDir, { recursive: true, force: true });
fs.mkdirSync(targetDir, { recursive: true });
fs.cpSync(sourceDir, targetDir, { recursive: true, dereference: true });

const skills = fs.readdirSync(targetDir).filter((name) =>
  fs.statSync(path.join(targetDir, name)).isDirectory()
);
console.log(`Synced ${skills.length} skills from .agents/skills -> .claude/skills`);
