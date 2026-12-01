// Builds the Forge hub (dist/) and every tool (dist/apps/<id>/).
import { build } from 'vite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const apps = ['planner', 'meals', 'workout', 'body', 'habits'];

// Hub first (it empties dist/), then each tool adds dist/apps/<id>.
console.log('> building Forge hub');
await build({ root, configFile: path.join(root, 'vite.config.ts') });

for (const id of apps) {
  console.log(`> building ${id}`);
  const appRoot = path.join(root, 'apps', id);
  await build({ root: appRoot, configFile: path.join(appRoot, 'vite.config.ts') });
}
console.log('Done. Start with: npm start');
