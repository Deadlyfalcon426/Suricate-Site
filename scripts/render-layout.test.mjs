import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cp, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {findHtmlPages, layoutStart, renderLayout, loadLayoutTemplates} from './render-layout.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const run = promisify(execFile);

test('one template edit reaches every page; invalid includes preserve all output', async t => {
  const fixture = await mkdtemp(join(tmpdir(), 'suricate-layout-'));
  t.after(() => rm(fixture, {recursive: true, force: true}));
  for (const directory of ['public', 'scripts', 'data']) {
    await cp(join(root, directory), join(fixture, directory), {recursive: true});
  }
  // A page without a navigation entry must be discovered and built too.
  await cp(join(fixture, 'public/404.html'), join(fixture, 'public/extra-page.html'));
  const publicURL = pathToFileURL(join(fixture, 'public') + '/');
  const pages = await findHtmlPages(publicURL);
  assert(pages.includes('extra-page.html'));
  const templates = await loadLayoutTemplates();
  const outputs = async () => Promise.all([...pages, 'sitemap.xml', 'robots.txt'].map(path => readFile(join(fixture, 'public', path), 'utf8')));
  const build = () => run(process.execPath, ['scripts/build-seo.mjs'], {cwd: fixture});
  const announcementPath = join(fixture, 'public/all-page-template/announcement.html');
  const announcement = await readFile(announcementPath, 'utf8');
  await writeFile(announcementPath, announcement.replace('SMALL LABEL. BIG PURPOSE.', 'ONE SHARED ANNOUNCEMENT.'));
  const footerPath = join(fixture, 'public/all-page-template/footer.html');
  const footerTemplate = await readFile(footerPath, 'utf8');
  await writeFile(footerPath, footerTemplate.replace('https://discord.gg/YfTGFKpcUW', 'https://discord.gg/shared-template-test'));
  await build();
  assert.equal(await readFile(announcementPath, 'utf8'), announcement.replace('SMALL LABEL. BIG PURPOSE.', 'ONE SHARED ANNOUNCEMENT.'), 'build leaves template sources untouched');
  for (const path of pages) {
    const html = await readFile(join(fixture, 'public', path), 'utf8');
    assert(html.includes('ONE SHARED ANNOUNCEMENT.'), path);
    assert(!html.includes('SMALL LABEL. BIG PURPOSE.'), path);
    assert.equal((html.match(/data-floating-socials/g) || []).length, path === 'index.html' ? 1 : 0, path);
    assert.equal(html.includes('<script src="/socials.js" defer></script>'), path === 'index.html', path);
    assert.equal((html.match(/https:\/\/discord.gg\/shared-template-test/g) || []).length, path === 'index.html' ? 2 : 1, path);
    assert(!html.includes('https://discord.gg/YfTGFKpcUW'), path);
    const header = html.match(/<header>[\s\S]*?<\/header>/)[0];
    const hasCurrentLink = templates.header.includes(`href="/${path}"`);
    if (hasCurrentLink) {
      const currentTag = [...header.matchAll(/<a\b[^>]*>/g)].find(match => match[0].includes('aria-current="page"'))?.[0];
      assert(currentTag?.includes(`href="/${path}"`), path);
    }
    assert.equal((header.match(/aria-current="page"/g) || []).length, hasCurrentLink ? 1 : 0, path);
    const footer = html.match(/<footer\b[\s\S]*?<\/footer>/)[0];
    assert.deepEqual([...footer.matchAll(/data-platform="([^"]+)"/g)].map(match => match[1]), ['discord', 'instagram', 'tiktok']);
    assert(html.includes('href="/header.css"'), path);
    assert(html.includes('href="/socials.css"'), path);
  }
  const generated = await outputs();
  await build();
  assert.deepEqual(await outputs(), generated, 'rebuilding is deterministic');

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
  assert.throws(() => renderLayout(html + layoutStart('footer'), 'index.html', templates), /exactly one/);
  const reversed = html.replace('footer.html START', 'footer.html TEMP').replace('footer.html END', 'footer.html START').replace('footer.html TEMP', 'footer.html END');
  assert.throws(() => renderLayout(reversed, 'index.html', templates), /reversed footer/);
});
