import { cp, lstat, mkdir, mkdtemp, readFile, readdir, realpath, rename, rm, writeFile } from 'node:fs/promises';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { loadPublicProfiles } from './load-staff.mjs';
import { validateSocialLinks } from './validate-socials.mjs';
import { build as viteBuild } from 'vite';
import { date, markdown, markdownInline, records, requiredText, validateAnimals, validateFaqs, validateUpdates } from './render-content.mjs';
import { validateSite } from './validate-site.mjs';
import { renderSitemap } from './render-sitemap.mjs';

const registry = Object.freeze({
  home: { path: 'index.html', prose: { hero: 'inline', mission: 'block', impact: 'inline', transparency: 'inline', explore: 'inline' } },
  animals: { path: 'animals.html' },
  collection: { path: 'collection.html' },
  checkout: { path: 'checkout.html', prose: { sandbox: 'block', 'payment-details': 'inline', tax: 'inline' } },
  team: { path: 'team.html' },
  updates: { path: 'updates.html' },
  'not-found': { path: '404.html' },
  'staff-dashboard': { path: 'staff/dashboard' },
  'server-error': { path: '500.html' }
});
/**
 * Return a target path only if it is strictly inside the workspace root.
 * @param {string} root
 * @param {string} target
 * @returns {string}
 */
export function confined(root, target) {
  const rel = relative(root, target);
  assert(rel && !isAbsolute(rel) && rel !== '..' && !rel.startsWith('..' + sep), 'Unsafe workspace path: ' + target);
  return target;
}
/**
 * Read filesystem metadata, returning null only when the path is missing.
 * @param {string} path
 * @returns {Promise<import("node:fs").Stats|null>}
 */
async function exists(path) {
  try { return await lstat(path); } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') return null;
    throw error;
  }
}
// Never follow symlinks or junctions out of maintained source trees.
/**
 * Validate a source tree recursively, rejecting symlinks and special files.
 * @param {string} path
 * @returns {Promise<void>}
 */
async function sourceTree(path) {
  const info = await lstat(path);
  assert(!info.isSymbolicLink(), 'Symlinked source: ' + path);
  if (info.isDirectory()) for (const entry of (await readdir(path)).sort()) await sourceTree(join(path, entry));
  else assert(info.isFile(), 'Source must be a regular file: ' + path);
}
/**
 * Read JSON with a source-path error message on failure.
 * @param {string} path
 * @returns {Promise<any>}
 */
async function json(path) {
  try { return JSON.parse(await readFile(path, 'utf8')); }
  catch (error) { throw new Error('Cannot read valid JSON from ' + path + ': ' + String(error)); }
}
/**
 * Reject unsafe local asset paths.
 * @param {*} value
 * @returns {void}
 */
function localResource(value) {
  assert(typeof value === 'string' && /^\/?(?:[\w-]+\/)*[\w.-]+(?:\?[\w=-]+)?$/.test(value) &&
    !value.split('/').includes('..'), 'Unsafe resource path');
}
/**
 * Validate page metadata, resource paths, and site origin before rendering.
 * @param {Array<{key: keyof typeof registry, path: string, delivery?: string, url: string,
 * sitemap: boolean, canonical: boolean, updated: string, title: string,
 * meta: Record<string, string|{pageTitle: true}>, styles: string[],
 * icon: string, verifications?: string[]}>} pages
 * @param {{origin: string, name: string}} site
 * @returns {void}
 */
function validateManifest(pages, site) {
  const origin = new URL(site.origin);
  assert(origin.protocol === 'https:' && origin.origin === site.origin, 'Site origin must be an HTTPS origin without a trailing slash');
  requiredText(site.name, 'Site name');
  assert(Array.isArray(pages) && pages.length === Object.keys(registry).length, 'Manifest must contain all registered pages');
  const seen = new Set();
  for (const page of pages) {
    assert(Object.hasOwn(registry, page.key) && registry[page.key].path === page.path, 'Unknown or unsafe page path');
    assert(!seen.has(page.key), 'Duplicate page'); seen.add(page.key);
    assert(page.key === 'staff-dashboard' ? page.delivery === 'function' : page.delivery === undefined,
      'Only the staff dashboard is Function-served');
    assert(page.url === (page.key === 'home' ? '/' : '/' + page.path.replace('.html', '')), 'Invalid canonical path');
    assert(typeof page.sitemap === 'boolean' && typeof page.canonical === 'boolean', 'Page flags must be boolean');
    if (['checkout', 'not-found', 'server-error', 'staff-dashboard'].includes(page.key)) {
      assert(!page.sitemap && !page.canonical && typeof page.meta.robots === 'string' && page.meta.robots.includes('noindex'), 'Private dashboard, checkout and error pages must remain noindex and excluded from sitemap');
    }
    date(page.updated); requiredText(page.title, 'Page title');
    assert(page.meta && typeof page.meta === 'object' && !Array.isArray(page.meta), 'Page metadata must be an object');
    for (const [name, value] of Object.entries(page.meta)) {
      assert(/^[a-z][a-z0-9_:-]*$/.test(name), 'Invalid metadata name');
      if (['og:title', 'twitter:title'].includes(name)) assert(typeof value === 'object' && value.pageTitle === true, 'Social title must reference page title');
      else requiredText(value, 'Metadata ' + name);
      if (['og:url', 'og:image', 'twitter:image'].includes(name)) assert(typeof value === 'string' && /^\/(?!\/)[\w/.-]*$/.test(value) && !value.includes('..'), 'Metadata URL must be origin-relative');
    }
    assert(Array.isArray(page.styles), 'Styles must be an array');
    page.styles.forEach(localResource); localResource(page.icon);
    if (page.verifications) {
      assert(Array.isArray(page.verifications), 'Verifications must be an array');
      page.verifications.forEach(value => requiredText(value, 'Verification'));
    }
  }
}

/**
 * Generate and validate the site before replacing the published output.
 * @param {string} [root] - Repository root; defaults to this script's parent directory.
 * @returns {Promise<void>}
 */
export async function build(root = fileURLToPath(new URL('../', import.meta.url))) {
  root = await realpath(root);
  const output = confined(root, join(root, 'public'));
  const generated = confined(root, join(root, '.suricate-generated'));
  const generatedInfo = await exists(generated);
  assert(!generatedInfo || (generatedInfo.isDirectory() && !generatedInfo.isSymbolicLink()), 'Generated modules must use a real directory');
  if (generatedInfo) await sourceTree(generated);
  /**
   * Reject an existing output path that is not a real directory.
   * @returns {Promise<void>}
   */
  const checkOutput = async () => {
    const info = await exists(output);
    assert(!info || (info.isDirectory() && !info.isSymbolicLink()), 'Output must be a real directory, never a symlink');
  };
  await checkOutput();
  for (const tree of ['data', 'content', 'src']) await sourceTree(join(root, tree));
  const site = await json(join(root, 'data/site.json'));
  const pages = await json(join(root, 'data/pages.json'));
  validateManifest(pages, site);
  const staticPath = confined(root, join(root, 'src/static'));
  const socials = await json(join(root, 'data/socials.json'));
  await validateSocialLinks(socials, { publicPath: staticPath });
  const animalData = await json(join(root, 'data/animals.json'));
  const faqs = await json(join(root, 'data/faqs.json'));
  validateAnimals(animalData);
  validateFaqs(faqs);
  const profiles = await loadPublicProfiles({ dataPath: join(root, 'data/staff.json'), orderPath: join(root, 'data/staff-order.json'), publicPath: staticPath });
  const updateData = await json(join(root, 'content/updates.json'));
  records(updateData, 'Updates');
  const renderedUpdates = [];
  for (const update of updateData) {
    assert(typeof update.bodyFile === 'string' && /^updates\/(?:[a-z0-9-]+\/)*[a-z0-9-]+\.md$/.test(update.bodyFile), 'Unsafe update body path');
    renderedUpdates.push({ ...update, body: await readFile(join(root, 'content', update.bodyFile), 'utf8') });
  }
  validateUpdates(renderedUpdates);
  const rendered = new Map();
  const mainByPage = new Map();
  // Only these fresh, confined directories are disposable.
  const staging = confined(root, await mkdtemp(join(root, '.suricate-build-')));
  const stagedSite = confined(staging, join(staging, 'site'));
  const previous = confined(staging, join(staging, 'previous'));
  try {
    // Compile the hydration entry and a separate build-only React renderer.
    const browserAssets = join(staging, 'browser');
    const rendererAssets = join(staging, 'renderer');
    await viteBuild({ root, configFile: false, publicDir: false, logLevel: 'error',
      build: { outDir: browserAssets, assetsDir: 'browser', emptyOutDir: false, manifest: true,
        rollupOptions: { input: join(root, 'src/client/hydrate.tsx') } } });
    const manifest = await json(join(browserAssets, '.vite/manifest.json'));
    const browserScript = '/' + manifest['src/client/hydrate.tsx'].file;
    await rm(join(browserAssets, '.vite'), { recursive: true });
    await viteBuild({ root, configFile: false, publicDir: false, logLevel: 'error',
      build: { ssr: join(root, 'scripts/render-react.tsx'), outDir: rendererAssets,
        emptyOutDir: false, rollupOptions: { output: { entryFileNames: 'render.mjs' } } } });
    const { renderPage, renderMain } = await import(pathToFileURL(join(rendererAssets, 'render.mjs')).href);
    for (const page of pages) {
      /** @type {Record<string, string>} */
      const prose = {};
      const proseDir = join(root, 'content', page.key);
      if (await exists(proseDir)) {
        for (const file of await readdir(proseDir)) assert(/^[a-z0-9-]+\.md$/.test(file), 'Unexpected prose file');
      }
      const entry = registry[/** @type {keyof typeof registry} */ (page.key)];
      for (const [name, mode] of Object.entries('prose' in entry ? entry.prose : {})) {
        const raw = await readFile(join(proseDir, name + '.md'), 'utf8');
        prose[name] = mode === 'inline' ? markdownInline(raw) : markdown(raw);
      }
      const content = {
        prose, animals: page.key === 'animals' ? animalData : [],
        faqs: page.key === 'home' ? faqs.map(/** @param {{question: string, open: boolean, answer: string}} faq */ faq => ({ question: faq.question, open: faq.open, answer: markdown(faq.answer) })) : [],
        profiles: page.key === 'team' ? profiles : [],
        updates: page.key === 'updates' ? renderedUpdates.map(update => ({
          id: update.id, title: update.title, date: update.date, body: markdown(update.body)
        })) : []
      };
      const props = { page, site, content, socials, browserScript };
      mainByPage.set(page.path, renderMain(props));
      rendered.set(page.path, renderPage(props));
    }
    await cp(staticPath, stagedSite, { recursive: true, errorOnExist: true, force: false, filter: path => relative(staticPath, path) !== 'tsconfig.json' && !relative(staticPath, path).split(sep).some(part => part.startsWith('.')) });
    assert(!(await exists(join(stagedSite, 'browser'))), 'Browser asset collision');
    await cp(join(browserAssets, 'browser'), join(stagedSite, 'browser'), { recursive: true, errorOnExist: true, force: false });
    for (const [path, html] of rendered) {
      if (path === 'staff/dashboard') continue;
      assert(!(await exists(join(stagedSite, path))), 'Static asset collides with generated page');
      await writeFile(join(stagedSite, path), html, 'utf8');
    }
    await writeFile(join(stagedSite, 'sitemap.xml'), renderSitemap({ site, pages, mainByPage }));
    await writeFile(join(stagedSite, 'robots.txt'), 'User-agent: *\nAllow: /\n\nSitemap: ' + site.origin + '/sitemap.xml\n');
    await validateSite(stagedSite, pages, rendered);
    await mkdir(generated, { recursive: true });
    // A string-only module can be bundled by Pages without Node build dependencies.
    const modulePath = join(generated, 'dashboard.js');
    const moduleInfo = await exists(modulePath);
    assert(!moduleInfo || (moduleInfo.isFile() && !moduleInfo.isSymbolicLink()), 'Unsafe generated module');
    const stagedModule = join(staging, 'dashboard.js');
    await writeFile(
      stagedModule,
      'export default ' + JSON.stringify(rendered.get('staff/dashboard')) + ';\n' +
      'export const browserScript = ' + JSON.stringify(browserScript) + ';\n',
      'utf8'
    );
    await checkOutput();
    if (await exists(output)) await rename(output, previous);
    let published = false;
    try {
      await rename(stagedSite, output);
      published = true;
      await rename(stagedModule, modulePath);
    }
    catch (error) {
      if (published) await rename(output, stagedSite);
      if (await exists(previous)) await rename(previous, output);
      throw error;
    }
    await rm(previous, { recursive: true, force: true });
  } finally {
    // Retain the backup for recovery if restoring the previous output failed.
    if (!(await exists(previous))) await rm(staging, { recursive: true, force: true });
  }
  console.log('Generated eight public pages, the private dashboard module, static assets, sitemap.xml and robots.txt.');
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await build();
