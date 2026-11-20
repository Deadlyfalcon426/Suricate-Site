import { cp, mkdtemp, readFile, rm, writeFile, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createHash } from 'node:crypto';
import { files } from './validate-site.mjs';
import { confined } from './build.mjs';

const run = promisify(execFile);
const root = fileURLToPath(new URL('../', import.meta.url));
export async function fixture(t) {
  const directory = await mkdtemp(join(tmpdir(), 'suricate-source-'));
  confined(tmpdir(), directory);
  t.after(() => rm(directory, { recursive: true, force: true }));
  for (const name of ['src', 'scripts', 'data', 'content', 'node_modules']) {
    await cp(join(root, name), join(directory, name), { recursive: true });
  }
  return {
    directory,
    read: path => readFile(join(directory, path), 'utf8'),
    json: async path => JSON.parse(await readFile(join(directory, path), 'utf8')),
    write: async (path, data) => {
      await mkdir(join(directory, path, '..'), { recursive: true });
      await writeFile(join(directory, path), typeof data === 'string' ? data : JSON.stringify(data));
    },
    build: () => run(process.execPath, ['scripts/build.mjs'], { cwd: directory })
  };
}
export async function hashes(directory) {
  return Object.fromEntries(await Promise.all((await files(directory)).map(async path =>
    [path, createHash('sha256').update(await readFile(join(directory, path))).digest('hex')])));
}
