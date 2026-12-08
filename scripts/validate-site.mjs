import assert from 'node:assert/strict';
import { readFile, readdir, lstat } from 'node:fs/promises';
import { join } from 'node:path';

/**
 * List sorted relative file paths recursively, rejecting symlinks.
 * @param {string} directory
 * @param {string} [prefix=""]
 * @returns {Promise<string[]>}
 */
export async function files(directory, prefix = '') {
  const result = [];
  for (const name of (await readdir(directory)).sort()) {
    const path = join(directory, name);
    const info = await lstat(path);
    assert(!info.isSymbolicLink(), 'Published assets cannot be symlinked');
    if (info.isDirectory()) result.push(...await files(path, prefix + name + '/'));
    else result.push(prefix + name);
  }
  return result;
}
/**
 * Validate staged pages, IDs, local links, and published asset boundaries.
 * @param {string} directory
 * @param {Array<{ path: string, key: string, delivery?: string }>} pages
 * @param {Map<string, string>} [rendered]
 * @returns {Promise<void>}
 */
export async function validateSite(directory, pages, rendered = new Map()) {
  const paths = await files(directory);
  const pathSet = new Set(paths);
  for (const path of paths) {
    assert(path === '_routes.json' || !/(?:^|\/)(?:\.[^/]+|functions|server|node_modules|data|content|templates)(?:\/|$)|\.(?:json|md|mjs|tsx?|jsx|env)$/i.test(path), 'Source file leaked into output: ' + path);
    if (path.endsWith('.html')) assert(pages.some(page => page.path === path), 'Unexpected static HTML: ' + path);
  }
  const idsByPage = new Map();
  const htmlByPage = new Map();
  for (const page of pages) {
    const privatePage = page.delivery === 'function';
    assert(privatePage ? !pathSet.has(page.path) : pathSet.has(page.path), 'Missing page or private page leaked: ' + page.path);
    const html = privatePage ? rendered.get(page.path) : await readFile(join(directory, page.path), 'utf8');
    assert(typeof html === 'string', 'Missing rendered page: ' + page.path);
    htmlByPage.set(page.path, html);
    assert(!html.includes('undefined') && !html.includes('${'), 'Unresolved template in ' + page.path);
    const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
    assert(new Set(ids).size === ids.length, 'Duplicate HTML ID in ' + page.path);
    idsByPage.set(page.path, new Set(ids));
    assert((html.match(/<main\b/g) || []).length === 1 && (html.match(/<\/main>/g) || []).length === 1, 'Page needs one main');
    assert((html.match(/class="announcement"/g) || []).length === 1, 'Page needs one announcement');
    assert((html.match(/<header\b/g) || []).length === 1 && (html.match(/<footer\b/g) || []).length === 1, 'Page needs one header and footer');
    assert(html.indexOf('class="announcement"') < html.indexOf('<header') && html.indexOf('</header>') < html.indexOf('<main') && html.indexOf('</main>') < html.indexOf('<footer'), 'Invalid layout order');
    assert((html.match(/data-footer-socials=/g) || []).length === 1, 'Page needs one footer social bar');
    assert((html.match(/data-floating-socials=/g) || []).length === (page.key === 'home' ? 1 : 0), 'Floating socials belong only on home');
    const header = html.match(/<header\b[\s\S]*?<\/header>/)?.[0] || '';
    const current = [...header.matchAll(/<a\b[^>]*aria-current="page"[^>]*>/g)].map(match => match[0]);
    const expected = ['collection', 'animals', 'team', 'updates'].includes(page.key);
    assert(current.length === (expected ? 1 : 0) && current.every(tag => tag.includes('href="/' + page.path + '"')), 'Incorrect current navigation');
    if (page.key === 'animals') assert((html.match(/class="card"/g) || []).length === 20, 'Expected 20 animals');
  }
  for (const [path, html] of htmlByPage) {
    for (const [, raw] of html.matchAll(/\b(?:src|href|action)="([^"]+)"/g)) {
      const url = raw.replaceAll('&amp;', '&');
      if (/^https:\/\//i.test(url)) { assert(new URL(url).hostname, 'Invalid HTTPS link'); continue; }
      assert(!/^(?:[a-z]+:|\/\/)/i.test(url) && !/[\\\s]/.test(url), 'Unsafe local link: ' + url);
      const [pathname, hash] = url.split('#');
      const target = pathname.split('?')[0].replace(/^\//, '') || path;
      if (['api/auth/login', 'api/auth/logout', 'staff/dashboard'].includes(target)) {
        assert(url === '/' + target, 'Invalid Function destination: ' + url);
        continue;
      }
      assert(!target.split('/').includes('..') && pathSet.has(target), 'Missing local destination: ' + url);
      if (hash) assert(idsByPage.get(target)?.has(hash), 'Missing anchor: ' + url);
    }
  }
}
