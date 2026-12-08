import { cp, lstat, mkdir, mkdtemp, readFile, readdir, realpath, rename, rm, writeFile } from 'node:fs/promises';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { renderStaff } from './render-staff.mjs';
import { loadLayoutTemplates } from './render-layout.mjs';
import { date, markdown, records, requiredText } from './render-content.mjs';
import { escapeHtml as e } from './render-socials.mjs';
import { document } from '../src/templates/document.mjs';
import { layout } from '../src/templates/layout.mjs';
import { validateSite } from './validate-site.mjs';
import { render as home } from '../src/templates/pages/home.mjs';
import { render as animals } from '../src/templates/pages/animals.mjs';
import { render as collection } from '../src/templates/pages/collection.mjs';
import { render as checkout } from '../src/templates/pages/checkout.mjs';
import { render as team } from '../src/templates/pages/team.mjs';
import { render as updates } from '../src/templates/pages/updates.mjs';
import { render as notFound } from '../src/templates/pages/not-found.mjs';
import { render as dashboard } from '../src/templates/pages/staff-dashboard.mjs';

const registry = Object.freeze({
  home: { path: 'index.html', render: home },
  animals: { path: 'animals.html', render: animals },
  collection: { path: 'collection.html', render: collection },
  checkout: { path: 'checkout.html', render: checkout },
  team: { path: 'team.html', render: team },
  updates: { path: 'updates.html', render: updates },
  'not-found': { path: '404.html', render: notFound },
  'staff-dashboard': { path: 'staff/dashboard', render: dashboard }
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
  try { return await lstat(path); } catch (error) { if (error.code === 'ENOENT') return null; throw error; }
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
  catch (error) { throw new Error('Cannot read valid JSON from ' + path + ': ' + error.message); }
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
 * scripts: Array<{src: string, location: string}>, icon: string, verifications?: string[]}>} pages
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
    if (['checkout', 'not-found', 'staff-dashboard'].includes(page.key)) {
      assert(!page.sitemap && !page.canonical && typeof page.meta.robots === 'string' && page.meta.robots.includes('noindex'), 'Private dashboard, checkout and 404 must remain noindex and excluded from sitemap');
    }
    date(page.updated); requiredText(page.title, 'Page title');
    assert(page.meta && typeof page.meta === 'object' && !Array.isArray(page.meta), 'Page metadata must be an object');
    for (const [name, value] of Object.entries(page.meta)) {
      assert(/^[a-z][a-z0-9_:-]*$/.test(name), 'Invalid metadata name');
      if (['og:title', 'twitter:title'].includes(name)) assert(typeof value === 'object' && value.pageTitle === true, 'Social title must reference page title');
      else requiredText(value, 'Metadata ' + name);
      if (['og:url', 'og:image', 'twitter:image'].includes(name)) assert(typeof value === 'string' && /^\/(?!\/)[\w/.-]*$/.test(value) && !value.includes('..'), 'Metadata URL must be origin-relative');
    }
    assert(Array.isArray(page.styles) && Array.isArray(page.scripts), 'Styles and scripts must be arrays');
    page.styles.forEach(localResource); localResource(page.icon);
    for (const script of page.scripts) {
      localResource(script.src);
      assert(['head', 'body'].includes(script.location), 'Invalid script location');
    }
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
  const templates = await loadLayoutTemplates(pathToFileURL(join(root, 'src/templates/layout') + sep), {
    dataPath: join(root, 'data/socials.json'), publicPath: staticPath
  });
  const animalData = await json(join(root, 'data/animals.json'));
  const faqs = await json(join(root, 'data/faqs.json'));
  const profiles = await renderStaff({ dataPath: join(root, 'data/staff.json'), orderPath: join(root, 'data/staff-order.json'), publicPath: staticPath });
  const updateData = await json(join(root, 'content/updates.json'));
  records(updateData, 'Updates');
  const renderedUpdates = [];
  for (const update of updateData) {
    assert(typeof update.bodyFile === 'string' && /^updates\/(?:[a-z0-9-]+\/)*[a-z0-9-]+\.md$/.test(update.bodyFile), 'Unsafe update body path');
    renderedUpdates.push({ ...update, body: await readFile(join(root, 'content', update.bodyFile), 'utf8') });
  }
  const rendered = new Map();
  for (const page of pages) {
    const copy = await json(join(root, 'data/pages', page.key + '.json'));
    assert(copy && typeof copy === 'object' && !Array.isArray(copy), 'Page copy must be an object');
    Object.entries(copy).forEach(([key, value]) => requiredText(value, 'Page copy ' + key));
    /** @type {Record<string, string>} */
    const prose = {};
    const proseDir = join(root, 'content', page.key);
    if (await exists(proseDir)) for (const file of (await readdir(proseDir)).sort()) {
      assert(/^[a-z0-9-]+\.md$/.test(file), 'Unexpected prose file');
      prose[file.slice(0, -3)] = await readFile(join(proseDir, file), 'utf8');
      markdown(prose[file.slice(0, -3)]);
    }
    const main = registry[/** @type {keyof typeof registry} */ (page.key)].render({ copy, prose, animals: animalData, faqs, profiles, updates: renderedUpdates });
    rendered.set(page.path, document({ site, page, body: layout(main, page, templates) }));
  }
  // Only these fresh, confined directories are disposable.
  const staging = confined(root, await mkdtemp(join(root, '.suricate-build-')));
  const stagedSite = confined(staging, join(staging, 'site'));
  const previous = confined(staging, join(staging, 'previous'));
  try {

    await cp(staticPath, stagedSite, { recursive: true, errorOnExist: true, force: false, filter: path => relative(staticPath, path) !== 'tsconfig.json' && !relative(staticPath, path).split(sep).some(part => part.startsWith('.')) });
    for (const [path, html] of rendered) {
      if (path === 'staff/dashboard') continue;
      assert(!(await exists(join(stagedSite, path))), 'Static asset collides with generated page');
      await writeFile(join(stagedSite, path), html, 'utf8');
    }
    await writeFile(join(stagedSite, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
      pages.filter(page => page.sitemap).map(page => `  <url><loc>${e(site.origin + page.url)}</loc><lastmod>${page.updated}</lastmod></url>`).join('\n') + '\n</urlset>\n');
    await writeFile(join(stagedSite, 'robots.txt'), 'User-agent: *\nAllow: /\n\nSitemap: ' + site.origin + '/sitemap.xml\n');
    await validateSite(stagedSite, pages, rendered);
    await mkdir(generated, { recursive: true });
    // A string-only module can be bundled by Pages without Node build dependencies.
    const modulePath = join(generated, 'dashboard.js');
    const moduleInfo = await exists(modulePath);
    assert(!moduleInfo || (moduleInfo.isFile() && !moduleInfo.isSymbolicLink()), 'Unsafe generated module');
    const stagedModule = join(staging, 'dashboard.js');
    await writeFile(stagedModule, 'export default ' + JSON.stringify(rendered.get('staff/dashboard')) + ';\n', 'utf8');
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
  console.log('Generated seven public pages, the private dashboard module, static assets, sitemap.xml and robots.txt.');
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await build();
