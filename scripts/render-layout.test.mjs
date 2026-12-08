import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { rm } from 'node:fs/promises';
import { fixture, hashes } from './test-helpers.mjs';
import { layoutStart, renderLayout, loadLayoutTemplates } from './render-layout.mjs';

test('source-only build, shared templates, SEO, navigation and footer behavior', async t => {
  const f = await fixture(t);
  const sourceHashes = await hashes(join(f.directory, 'src'));
  await f.build();
  assert.deepEqual(await hashes(join(f.directory, 'src')), sourceHashes);
  const pages = await f.json('data/pages.json');
  const templates = await loadLayoutTemplates();
  const sitemap = await f.read('public/sitemap.xml');
  for (const page of pages) {
    const html = page.delivery === 'function' ? JSON.parse((await f.read('.suricate-generated/dashboard.js')).slice('export default '.length, -2)) : await f.read('public/' + page.path);
    assert.equal(html.includes('<link rel="canonical"'), page.canonical);
    if (page.canonical) assert(html.includes(`href="https://projectsuricate.studio${page.url}"`));
    assert.equal(sitemap.includes(`<loc>https://projectsuricate.studio${page.url}</loc>`), page.sitemap);
    const header = html.match(/<header>[\s\S]*?<\/header>/)[0];
    assert.equal((header.match(/aria-current="page"/g) || []).length, templates.header.includes(`href="/${page.path}"`) ? 1 : 0);
    if (header.includes('aria-current=')) assert(header.includes(`href="/${page.path}"`));
    assert.equal((html.match(/data-floating-socials/g) || []).length, page.key === 'home' ? 1 : 0);
    assert.equal((html.match(/data-footer-socials/g) || []).length, 1);
    assert.equal((html.match(/<header>/g) || []).length, 1);
    assert.equal((html.match(/<footer\b/g) || []).length, 1);
    assert(html.indexOf('</header>') < html.indexOf('<main'));
    assert(html.indexOf('</main>') < html.indexOf('<footer'));
    if (['checkout', 'not-found', 'server-error', 'staff-dashboard'].includes(page.key)) assert.match(html, /name="robots" content="noindex/);
    const footer = html.match(/<footer[\s\S]*?<\/footer>/)[0];
    assert.deepEqual([...footer.matchAll(/data-platform="([^"]+)"/g)].map(m => m[1]), ['discord','instagram','tiktok']);
    assert(footer.includes('target="_blank" rel="noopener noreferrer"'));
  }
  const home = await f.read('public/index.html');
  assert.equal((home.match(/name="google-site-verification"/g) || []).length, 2);
  const schema = JSON.parse(home.match(/application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  assert.equal(schema['@graph'][1].publisher['@id'], 'https://projectsuricate.studio/#organization');
  const announcement = await f.read('src/templates/layout/announcement.mjs');
  await f.write('src/templates/layout/announcement.mjs', announcement.replace('SMALL LABEL. BIG PURPOSE.', 'ONE SHARED ANNOUNCEMENT.'));
  const socials = await f.json('data/socials.json');
  socials[0].url = 'https://discord.gg/shared-template-test'; socials[0].title = 'Supplied organization label';
  await f.write('data/socials.json', socials);
  await f.build();
  for (const page of pages) {
    const html = page.delivery === 'function' ? JSON.parse((await f.read('.suricate-generated/dashboard.js')).slice('export default '.length, -2)) : await f.read('public/' + page.path);
    assert(html.includes('ONE SHARED ANNOUNCEMENT.'));
    assert.equal((html.match(/https:\/\/discord.gg\/shared-template-test/g) || []).length, page.key === 'home' ? 2 : 1);
    assert(html.includes('alt="Supplied organization label"'));
  }
  const generated = await hashes(join(f.directory, 'public'));
  for (const bad of ['{', '{}', JSON.stringify(['https://example.org']), JSON.stringify([{...socials[0], platform:'unknown'}])]) {
    await f.write('data/socials.json', bad);
    await assert.rejects(f.build());
    assert.deepEqual(await hashes(join(f.directory, 'public')), generated);
  }
  await f.write('data/socials.json', socials);
  await rm(join(f.directory, 'src/static/assets/social-logos/discord.svg'));
  await assert.rejects(f.build(), /missing SVG asset/);
  assert.deepEqual(await hashes(join(f.directory, 'public')), generated);
  // Generated boundaries remain useful diagnostics; editing output is unnecessary.
  assert.throws(() => renderLayout(home + layoutStart('footer'), 'index.html', templates), /exactly one/);
  const reversed = home.replace('footer.html START', 'footer.html TEMP').replace('footer.html END', 'footer.html START').replace('footer.html TEMP', 'footer.html END');
  assert.throws(() => renderLayout(reversed, 'index.html', templates), /reversed footer/);
});
