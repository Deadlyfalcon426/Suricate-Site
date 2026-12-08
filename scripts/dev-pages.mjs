import { watch } from 'node:fs';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { build } from './build.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
await build(root);
const runner = spawn(process.execPath, [
  fileURLToPath(new URL('../node_modules/wrangler/bin/wrangler.js', import.meta.url)),
  'pages', 'dev', 'public', '--local-protocol', 'https', ...process.argv.slice(2)
], { cwd: root, stdio: 'inherit' });

let rebuilding = false;
let dirty = false;
/** @type {ReturnType<typeof setTimeout> | undefined} */
let timer;

async function rebuild() {
  dirty = true;
  if (rebuilding) return;
  rebuilding = true;
  while (dirty) {
    dirty = false;
    try { await build(root); console.log('Rebuilt. Refresh your browser to see changes.'); }
    catch (error) { console.error(error); }
  }
  rebuilding = false;
}

const watchers = ['src', 'data', 'content', 'scripts'].map(directory =>
  watch(new URL('../' + directory, import.meta.url), { recursive: true }, () => {
    clearTimeout(timer);
    timer = setTimeout(() => { void rebuild(); }, 150);
  }));

function stop() {
  clearTimeout(timer);
  watchers.forEach(watcher => watcher.close());
  runner.kill();
}
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
runner.on('exit', code => {
  watchers.forEach(watcher => watcher.close());
  clearTimeout(timer);
  process.exitCode = code ?? 1;
});
