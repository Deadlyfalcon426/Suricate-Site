import { cp, mkdtemp, readFile, rm, writeFile, mkdir, lstat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createHash } from 'node:crypto';
import { files } from './validate-site.mjs';
import { confined } from './build.mjs';
import { build as viteBuild } from 'vite';
import { loadPublicProfiles } from './load-staff.mjs';
import { validateSocialLinks } from './validate-socials.mjs';

const run = promisify(execFile);
const root = fileURLToPath(new URL('../', import.meta.url));
/**
 * Copy maintained sources and dependencies into an isolated test workspace.
 * @param {import("node:test").TestContext} t
 * @returns {Promise<{ directory: string, read: function(string): Promise<string>, json: function(string): Promise<any>, write: function(string, *): Promise<void>, build: function(): Promise<Object> }>}
 */
export async function fixture(t) {
  const directory = await mkdtemp(join(tmpdir(), 'suricate-source-'));
  confined(tmpdir(), directory);
  t.after(() => rm(directory, { recursive: true, force: true }));
  for (const name of ['src', 'scripts', 'data', 'content']) {
    await cp(join(root, name), join(directory, name), { recursive: true });
  }
  await cp(join(root, 'tsconfig.json'), join(directory, 'tsconfig.json'));
  // Source-only builds need runtime dependencies, not Wrangler/browser binaries.
  // Use the lockfile's dependency classification to keep fixtures small as dev
  // tooling grows, without maintaining a second list of build dependencies.
  const lock = JSON.parse(await readFile(join(root, 'package-lock.json'), 'utf8'));
  for (const [path, info] of Object.entries(lock.packages)) {
    if (path.startsWith('node_modules/') && !/** @type {{dev?: boolean}} */ (info).dev) {
      // Optional native packages for other platforms are recorded but not installed.
      try { await lstat(join(root, path)); } catch (error) {
        if (error instanceof Error && 'code' in error && error.code === 'ENOENT') continue;
        throw error;
      }
      await cp(join(root, path), join(directory, path), { recursive: true });
    }
  }
  return {
    directory,
    /**
     * Read a fixture file as UTF-8 text.
     * @param {string} path
     * @returns {Promise<string>}
     */
    read: path => readFile(join(directory, path), 'utf8'),
    /**
     * Read and parse a fixture JSON file.
     * @param {string} path
     * @returns {Promise<any>}
     */
    json: async path => JSON.parse(await readFile(join(directory, path), 'utf8')),
    /**
     * Write fixture text or JSON, creating parent directories as needed.
     * @param {string} path
     * @param {*} data
     * @returns {Promise<void>}
     */
    write: async (path, data) => {
      await mkdir(join(directory, path, '..'), { recursive: true });
      await writeFile(join(directory, path), typeof data === 'string' ? data : JSON.stringify(data));
    },
    /**
     * Run the build inside the fixture workspace.
     * @returns {Promise<Object>}
     */
    build: () => run(process.execPath, ['scripts/build.mjs'], { cwd: directory })
  };
}

// Test JSX through the same Vite compiler used by the build.
let renderer;
async function testRenderer() {
  renderer ??= (async () => {
    await mkdir(join(root, '.cache'), { recursive: true });
    const directory = await mkdtemp(join(root, '.cache/test-render-'));
    try {
      await viteBuild({ root, configFile: false, publicDir: false, logLevel: 'error',
        build: { ssr: join(root, 'scripts/test-render.tsx'), outDir: directory,
          rollupOptions: { output: { entryFileNames: 'render.mjs' } } } });
      return await import(pathToFileURL(join(directory, 'render.mjs')).href);
    } finally { await rm(directory, { recursive: true, force: true }); }
  })();
  return renderer;
}

/** @param {Parameters<typeof loadPublicProfiles>[0]} options */
export async function renderStaff(options) {
  const profiles = await loadPublicProfiles(options);
  return (await testRenderer()).profileMarkup(profiles);
}

/** @param {import('../src/types/content.ts').SocialLink[]} links
 * @param {{publicPath?: string, newTab?: boolean}} options */
export async function renderSocials(links, options = {}) {
  await validateSocialLinks(links, options);
  return (await testRenderer()).socialMarkup(links, options.newTab ?? false).replaceAll('</a><a', '</a>\n<a');
}
/**
 * Hash every file by relative path for output and source comparisons.
 * @param {string} directory
 * @returns {Promise<Object<string, string>>}
 */
export async function hashes(directory) {
  return Object.fromEntries(await Promise.all((await files(directory)).map(async path =>
    [path, createHash('sha256').update(await readFile(join(directory, path))).digest('hex')])));
}
