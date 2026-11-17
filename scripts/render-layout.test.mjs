import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { findHtmlPages, layoutStart, renderLayout, loadLayoutTemplates } from './render-layout.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const run = promisify(execFile);

test('production SEO uses the custom domain and updates can contain articles', async t => {
  const fixture = await mkdtemp(join(tmpdir(), 'suricate-seo-'));
  t.after(() => rm(fixture, { recursive: true, force: true }));
  for (const directory of ['public', 'scripts', 'data']) {
    await cp(join(root, directory), join(fixture, directory), { recursive: true });
  }
  const build = () => run(process.execPath, ['scripts/build.mjs'], { cwd: fixture });
  await build(); // The current empty state remains valid.
  const updatesPath = join(fixture, 'public/updates.html');
  const updates = await readFile(updatesPath, 'utf8');
  const article = '<article><h2>Project news</h2><p>Our next milestone is ready.</p></article>';
  assert.match(updates, /<section class="empty"[\s\S]*?<\/section>/);
  await writeFile(
    updatesPath,
    updates.replace(/<section class="empty"[\s\S]*?<\/section>/, article)
  );
  await build();
  const published = await readFile(updatesPath, 'utf8');
  assert(published.includes(article));
  assert(!published.includes('No updates yet.'));

  const base = 'https://projectsuricate.studio';
  const pages = JSON.parse(await readFile(join(fixture, 'scripts/seo-pages.json'), 'utf8'));
  const sitemap = await readFile(join(fixture, 'public/sitemap.xml'), 'utf8');
  for (const page of pages) {
    const html = await readFile(join(fixture, 'public', page.path), 'utf8');
    assert(html.includes(`<link rel="canonical" href="${base}${page.url}">`), page.path);
    assert(!html.includes('suricate-site.pages.dev'), page.path);
    assert(sitemap.includes(`<loc>${base}${page.url}</loc>`), page.path);
  }
  assert(!sitemap.includes('suricate-site.pages.dev'));
  const robots = await readFile(join(fixture, 'public/robots.txt'), 'utf8');
  assert(robots.includes(`Sitemap: ${base}/sitemap.xml`));
  assert(!robots.includes('suricate-site.pages.dev'));
  const homepage = await readFile(join(fixture, 'public/index.html'), 'utf8');
  assert(homepage.includes(`<meta property="og:url" content="${base}/">`));
  assert(homepage.includes(`<meta property="og:image" content="${base}/assets/logo.jpg">`));
  assert(homepage.includes(`<meta name="twitter:image" content="${base}/assets/logo.jpg">`));
  const structuredData = JSON.parse(
    homepage.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]
  );
  const organization = structuredData['@graph'].find(item => item['@type'] === 'Organization');
  const website = structuredData['@graph'].find(item => item['@type'] === 'WebSite');
  assert.equal(organization['@id'], `${base}/#organization`);
  assert.equal(organization.url, `${base}/`);
  assert.equal(organization.logo, `${base}/assets/logo.jpg`);
  assert.equal(website['@id'], `${base}/#website`);
  assert.equal(website.url, `${base}/`);
  assert.equal(website.publisher['@id'], organization['@id']);
});

test('one template edit reaches every page; invalid includes preserve all output', async t => {
  const fixture = await mkdtemp(join(tmpdir(), 'suricate-layout-'));
  t.after(() => rm(fixture, { recursive: true, force: true }));
  for (const directory of ['public', 'scripts', 'data']) {
    await cp(join(root, directory), join(fixture, directory), { recursive: true });
  }
  // A page without a navigation entry must be discovered and built too.
  await cp(join(fixture, 'public/404.html'), join(fixture, 'public/extra-page.html'));
  const publicURL = pathToFileURL(join(fixture, 'public') + '/');
  const pages = await findHtmlPages(publicURL);
  assert(pages.includes('extra-page.html'));
  const templates = await loadLayoutTemplates();
  const outputs = async () =>
    Promise.all(
      [...pages, 'sitemap.xml', 'robots.txt'].map(path =>
        readFile(join(fixture, 'public', path), 'utf8')
      )
    );
  const build = () => run(process.execPath, ['scripts/build.mjs'], { cwd: fixture });
  const announcementPath = join(fixture, 'public/all-page-template/announcement.html');
  const announcement = await readFile(announcementPath, 'utf8');
  await writeFile(
    announcementPath,
    announcement.replace('SMALL LABEL. BIG PURPOSE.', 'ONE SHARED ANNOUNCEMENT.')
  );
  const socialsPath = join(fixture, 'data/socials.json');
  const socials = JSON.parse(await readFile(socialsPath, 'utf8'));
  socials[0].url = 'https://discord.gg/shared-template-test';
  socials[0].title = 'Supplied organization label';
  await writeFile(socialsPath, JSON.stringify(socials));
  await build();
  assert.equal(
    await readFile(announcementPath, 'utf8'),
    announcement.replace('SMALL LABEL. BIG PURPOSE.', 'ONE SHARED ANNOUNCEMENT.'),
    'build leaves template sources untouched'
  );
  for (const path of pages) {
    const html = await readFile(join(fixture, 'public', path), 'utf8');
    assert(html.includes('ONE SHARED ANNOUNCEMENT.'), path);
    assert(!html.includes('SMALL LABEL. BIG PURPOSE.'), path);
    assert.equal(
      (html.match(/data-floating-socials/g) || []).length,
      path === 'index.html' ? 1 : 0,
      path
    );
    assert.equal(
      html.includes('<script src="/socials.js" defer></script>'),
      path === 'index.html',
      path
    );
    assert.equal(
      (html.match(/https:\/\/discord.gg\/shared-template-test/g) || []).length,
      path === 'index.html' ? 2 : 1,
      path
    );
    assert(!html.includes('https://discord.gg/YfTGFKpcUW'), path);
    const organizationLinks = [...html.matchAll(/<a class="social-link"[^>]*href="https:\/\/discord.gg\/shared-template-test"[^>]*>[\s\S]*?<\/a>/g)];
    assert.equal(organizationLinks.length, path === 'index.html' ? 2 : 1, path);
    for (const [anchor] of organizationLinks) {
      assert(anchor.includes('alt="Supplied organization label"'), path);
      assert(!anchor.includes('aria-label='), path);
      assert(anchor.includes('target="_blank" rel="noopener noreferrer"'), path);
    }
    const header = html.match(/<header>[\s\S]*?<\/header>/)[0];
    const hasCurrentLink = templates.header.includes(`href="/${path}"`);
    if (hasCurrentLink) {
      const currentTag = [...header.matchAll(/<a\b[^>]*>/g)].find(match =>
        match[0].includes('aria-current="page"')
      )?.[0];
      assert(currentTag?.includes(`href="/${path}"`), path);
    }
    assert.equal((header.match(/aria-current="page"/g) || []).length, hasCurrentLink ? 1 : 0, path);
    const footer = html.match(/<footer\b[\s\S]*?<\/footer>/)[0];
    assert.deepEqual(
      [...footer.matchAll(/data-platform="([^"]+)"/g)].map(match => match[1]),
      ['discord', 'instagram', 'tiktok']
    );
    assert(html.includes('href="/header.css"'), path);
    assert(html.includes('href="/socials.css"'), path);
  }
  const generated = await outputs();
  await build();
  assert.deepEqual(await outputs(), generated, 'rebuilding is deterministic');

  for (const invalidData of ['{', '{}', JSON.stringify(['https://example.org']),
    JSON.stringify([{ ...socials[0], platform: 'unknown' }]),
    JSON.stringify([{ ...socials[0], title: '' }]),
    JSON.stringify([{ ...socials[0], url: 'http://example.org' }])]) {
    await writeFile(socialsPath, invalidData);
    await assert.rejects(build(), /Social links:/);
    assert.deepEqual(await outputs(), generated, 'invalid organization data writes no output');
  }
  await writeFile(socialsPath, JSON.stringify(socials));
  const iconPath = join(fixture, 'public/assets/social-logos/discord.svg');
  const icon = await readFile(iconPath);
  await rm(iconPath);
  await assert.rejects(build(), /missing SVG asset/);
  assert.deepEqual(await outputs(), generated, 'missing organization icon writes no output');
  await writeFile(iconPath, icon);

  const pagePath = join(fixture, 'public/404.html');
  const page = await readFile(pagePath, 'utf8');
  await writeFile(pagePath, page.replace(layoutStart('header'), ''));
  const invalid = await outputs();
  await assert.rejects(build(), /Shared layout: 404.html must contain exactly one/);
  assert.deepEqual(await outputs(), invalid, 'failed validation writes no pages or crawl files');
});

test('include markers reject duplicates and reversed ordering', async () => {
  const templates = await loadLayoutTemplates();
  const html = await readFile(join(root, 'public/index.html'), 'utf8');
  assert.throws(
    () => renderLayout(html + layoutStart('footer'), 'index.html', templates),
    /exactly one/
  );
  const reversed = html
    .replace('footer.html START', 'footer.html TEMP')
    .replace('footer.html END', 'footer.html START')
    .replace('footer.html TEMP', 'footer.html END');
  assert.throws(() => renderLayout(reversed, 'index.html', templates), /reversed footer/);
});
