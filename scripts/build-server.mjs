import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

await build({
  entryPoints: [path.join(root, 'src/server/index.ts')],
  outfile: path.join(root, 'server.js'),
  bundle: true,
  platform: 'node',
  format: 'cjs',
  target: 'node18',
  sourcemap: false,
  banner: {
    js: '// AUTO-GENERATED from src/server/ via `npm run build:server`. Do not edit directly.\n',
  },
});

console.log('Built server.js from src/server/index.ts');
