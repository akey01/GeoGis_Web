import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const nextDir = path.join(rootDir, '.next');
if (fs.existsSync(nextDir)) {
  fs.rmSync(nextDir, { recursive: true, force: true });
  console.log('[prebuild] Cleared stale .next cache directory.');
}

const requiredModules = [
  path.join(rootDir, 'node_modules', '@tailwindcss', 'postcss', 'package.json'),
  path.join(rootDir, 'node_modules', 'tailwindcss', 'package.json'),
  path.join(rootDir, 'node_modules', 'ol', 'package.json'),
  path.join(rootDir, 'node_modules', 'proj4', 'package.json'),
  path.join(rootDir, 'node_modules', 'pdf-lib', 'package.json'),
];

for (const modPath of requiredModules) {
  if (!fs.existsSync(modPath)) {
    console.error(`[prebuild] Missing required build module: ${modPath}`);
    process.exit(1);
  }
}

console.log('[prebuild] Verified build and geodesic modules in node_modules.');
