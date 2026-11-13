import {readFile, writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {renderStaff} from './render-staff.mjs';
import {findHtmlPages, loadLayoutTemplates, renderLayout} from './render-layout.mjs';

const base = 'https://suricate-site.pages.dev';
const publicDirectory = new URL('../public/', import.meta.url);
const pages = JSON.parse(await readFile(new URL('./seo-pages.json', import.meta.url), 'utf8'));
const templates = await loadLayoutTemplates();
const renderedPages = new Map();
for (const path of await findHtmlPages(publicDirectory)) {
  renderedPages.set(path, renderLayout(await readFile(new URL(path, publicDirectory), 'utf8'), path, templates));
}

assert(Array.isArray(pages) && pages.length > 0);
const seen = new Set();
for (const page of pages) {
  assert(/^[a-zA-Z0-9_/-]+\.html$/.test(page.path) && !page.path.includes('..'));
  assert(/^\/(?:[a-zA-Z0-9_/-]*)$/.test(page.url));
  assert(!seen.has(page.url));
  seen.add(page.url);
  assert(/^\d{4}-\d{2}-\d{2}$/.test(page.updated));
  assert(new Date(page.updated + 'T00:00:00Z').toISOString().slice(0, 10) === page.updated);

  const html = renderedPages.get(page.path);
  assert(html.includes('href="' + base + page.url + '"'));
}

// Validate the maintained pages before writing either generated crawl file.
const homepage = renderedPages.get('index.html');
assert(homepage.includes('bCFWmUChzLqMeaS2URQ4YZWfXSy2wWzRYod60xF5UDg'));
assert(homepage.includes('id="explore-project"'));
assert(homepage.includes('<a href="/updates.html">Updates</a>'));
assert(!homepage.includes('/updates/2026-11-05-project-status'));
const animals = renderedPages.get('animals.html');
assert((animals.match(/class="card"/g) || []).length === 20);
const updates = renderedPages.get('updates.html');
assert(updates.includes('No updates yet.') && !updates.includes('<article'));
const staff = renderLayout(await renderStaff(), 'staff.html', templates);
assert(staff.includes('<title>Staff | Project Suricate</title>'));
renderedPages.set('staff.html', staff);

const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
  + pages.map(page => '  <url><loc>' + base + page.url + '</loc><lastmod>' + page.updated + '</lastmod></url>').join('\n')
  + '\n</urlset>\n';
for (const [path, html] of renderedPages) await writeFile(new URL(path, publicDirectory), html);
await writeFile(new URL('sitemap.xml', publicDirectory), xml);
await writeFile(new URL('robots.txt', publicDirectory), 'User-agent: *\nAllow: /\n\nSitemap: ' + base + '/sitemap.xml\n');
console.log('Validated ' + pages.length + ' indexable pages, staff data, 20 animal cards, and empty updates page; generated shared layout for ' + renderedPages.size + ' pages, staff profiles, sitemap.xml and robots.txt.');
