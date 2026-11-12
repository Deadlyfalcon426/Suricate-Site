import {readFile, writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {renderStaff} from './render-staff.mjs';

const base = 'https://suricate-site.pages.dev';
const publicDirectory = new URL('../public/', import.meta.url);
const pages = JSON.parse(await readFile(new URL('./seo-pages.json', import.meta.url), 'utf8'));

assert(Array.isArray(pages) && pages.length > 0);
const seen = new Set();
for (const page of pages) {
  assert(/^[a-zA-Z0-9_/-]+\.html$/.test(page.path) && !page.path.includes('..'));
  assert(/^\/(?:[a-zA-Z0-9_/-]*)$/.test(page.url));
  assert(!seen.has(page.url));
  seen.add(page.url);
  assert(/^\d{4}-\d{2}-\d{2}$/.test(page.updated));
  assert(new Date(page.updated + 'T00:00:00Z').toISOString().slice(0, 10) === page.updated);

  const html = await readFile(new URL(page.path, publicDirectory), 'utf8');
  assert(html.includes('href="' + base + page.url + '"'));
}

// Validate the maintained pages before writing either generated crawl file.
const homepage = await readFile(new URL('index.html', publicDirectory), 'utf8');
assert(homepage.includes('bCFWmUChzLqMeaS2URQ4YZWfXSy2wWzRYod60xF5UDg'));
assert(homepage.includes('id="explore-project"'));
assert(homepage.includes('<a href="/updates.html">Updates</a>'));
assert(!homepage.includes('/updates/2026-11-05-project-status'));
const animals = await readFile(new URL('animals.html', publicDirectory), 'utf8');
assert((animals.match(/class="card"/g) || []).length === 20);
const updates = await readFile(new URL('updates.html', publicDirectory), 'utf8');
assert(updates.includes('No updates yet.') && !updates.includes('<article'));
const staff = await renderStaff();
assert(staff.includes('<title>Staff | Project Suricate</title>'));

const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
  + pages.map(page => '  <url><loc>' + base + page.url + '</loc><lastmod>' + page.updated + '</lastmod></url>').join('\n')
  + '\n</urlset>\n';
await writeFile(new URL('staff.html', publicDirectory), staff);
await writeFile(new URL('sitemap.xml', publicDirectory), xml);
await writeFile(new URL('robots.txt', publicDirectory), 'User-agent: *\nAllow: /\n\nSitemap: ' + base + '/sitemap.xml\n');
console.log('Validated ' + pages.length + ' indexable pages, staff data, 20 animal cards, and empty updates page; generated staff profiles, sitemap.xml and robots.txt.');
