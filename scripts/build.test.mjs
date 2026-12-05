import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join, resolve } from 'node:path';
import { readFile, lstat, rm, symlink } from 'node:fs/promises';
import { fixture, hashes } from './test-helpers.mjs';
import { markdown, markdownInline, contentUrl } from './render-content.mjs';
import { confined } from './build.mjs';

test('Markdown preserves links, emphasis and escaping with raw HTML disabled', () => {
  assert.equal(markdown('A **bold** [link](/animals.html#axolotl).'), '<p>A <strong>bold</strong> <a href="/animals.html#axolotl">link</a>.</p>');
  assert.equal(markdownInline('A & B <script>alert(1)</script>'), 'A &amp; B &lt;script&gt;alert(1)&lt;/script&gt;');
  for (const source of ['[x](javascript:alert)', '[x](data:text/html,hi)', '[x](/animals)', '![x](/assets/logo.jpg)', '[x](//evil.example)', '[x](../staff.html)']) {
    assert.throws(() => markdown(source), /URL|links|images/);
  }
  for (const url of ['/../animals.html', 'https://user:password@example.org', '\\evil', '/animals.html\n']) assert.throws(() => contentUrl(url));
  assert.throws(() => confined(resolve('workspace'), resolve('outside')), /Unsafe workspace path/);
});

test('clean checkout builds deterministically, removes stale output, copies bytes, and never edits sources', async t => {
  const f = await fixture(t);
  const sources = {};
  for (const tree of ['src', 'scripts', 'data', 'content']) sources[tree] = await hashes(join(f.directory, tree));
  await assert.rejects(lstat(join(f.directory, 'public')), { code: 'ENOENT' });
  await f.build();
  const output = await hashes(join(f.directory, 'public'));
  const assets = await hashes(join(f.directory, 'src/static'));
  for (const [path, hash] of Object.entries(assets)) if (!path.split('/').some(part => part.startsWith('.'))) assert.equal(output[path], hash, path);
  await f.write('public/stale.html', 'stale output');
  await f.write('public/index.html', 'edited generated content');
  await f.build();
  assert.deepEqual(await hashes(join(f.directory, 'public')), output);
  for (const tree of Object.keys(sources)) assert.deepEqual(await hashes(join(f.directory, tree)), sources[tree]);
  const sitemap = await f.read('public/sitemap.xml');
  assert(!sitemap.includes('/checkout') && !sitemap.includes('/404') && !sitemap.includes('/500'));
  assert(sitemap.includes('xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"'));
  const entries = [...sitemap.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(match => match[1]);
  const pages = (await f.json('data/pages.json')).filter(page => page.sitemap);
  assert.equal(entries.length, pages.length);
  const staff = await f.json('data/staff.json');
  for (const [index, page] of pages.entries()) {
    assert(entries[index].includes(`<loc>https://projectsuricate.studio${page.url}</loc>`));
    assert(entries[index].includes(`<lastmod>${page.updated}</lastmod>`));
    const expected = page.key === 'home' ? ['/assets/logo.jpg'] : page.key === 'staff' ?
      [...new Set(staff.members.map(member => member.photo))].filter(photo => !photo.endsWith('/no_pfp_available.jpg')) : [];
    assert.deepEqual([...entries[index].matchAll(/<image:loc>(.*?)<\/image:loc>/g)].map(match => match[1]),
      expected.map(photo => 'https://projectsuricate.studio' + photo));
  }
  assert.equal(Object.keys(output).filter(path => path.endsWith('.html')).length, 8);
  assert(!Object.keys(output).some(path => /(?:\.json|\.md|\.mjs)$/.test(path)));
});

test('malformed content and staged validation failures preserve all prior output', async t => {
  const f = await fixture(t);
  await f.build();
  const baseline = await hashes(join(f.directory, 'public'));
  const cases = [
    ['data/animals.json', () => '{', /valid JSON/],
    ['data/animals.json', data => { data[1].id = data[0].id; return data; }, /duplicate ID/],
    ['data/animals.json', data => { data.pop(); return data; }, /20 animals/],
    ['data/animals.json', data => { data[0].name = ''; return data; }, /nonempty/],
    ['data/animals.json', data => { data[0].id = 'navigation'; return data; }, /Duplicate HTML ID/],
    ['data/pages.json', data => { data[0].path = '../index.html'; return data; }, /unsafe page/],
    ['data/pages.json', data => { data[0].updated = '2026-02-30'; return data; }, /date/],
    ['data/pages.json', data => { data[0].styles.push('/missing.css'); return data; }, /Missing local/],
    ['data/pages.json', data => { data[3].sitemap = true; return data; }, /noindex/],
    ['data/pages.json', data => { data.find(page => page.key === 'server-error').sitemap = true; return data; }, /noindex/],
    ['data/pages.json', data => { data[0].styles.push('../style.css'); return data; }, /Unsafe resource/],
    ['data/faqs.json', data => { data[0].answer = '[oops](/missing.html)'; return data; }, /Missing local/],
    ['data/faqs.json', data => { data[0].answer = '[oops](javascript:alert)'; return data; }, /Unsafe Markdown/],
    ['content/updates.json', () => [{ id: 'test-update', title: 'News', date: '2026-11-20', bodyFile: '../secret.md' }], /Unsafe update/]
  ];
  for (const [path, mutate, expected] of cases) {
    const original = await f.read(path);
    await f.write(path, mutate(JSON.parse(original)));
    await assert.rejects(f.build(), expected);
    assert.deepEqual(await hashes(join(f.directory, 'public')), baseline);
    await f.write(path, original);
  }
  await f.write('src/static/secret.json', '{}');
  await assert.rejects(f.build(), /Source file leaked/);
  assert.deepEqual(await hashes(join(f.directory, 'public')), baseline);
});

test('updates remain on the existing page and production URL comes from site data', async t => {
  const f = await fixture(t);
  await f.build();
  assert((await f.read('public/updates.html')).includes('No updates yet.'));
  await f.write('content/updates.json', [{ id: 'first-update', title: 'A & B', date: '2026-11-20', bodyFile: 'updates/first.md' }]);
  await f.write('content/updates/first.md', 'A **milestone**.\n\n[Meet the staff](/staff.html).');
  const site = await f.json('data/site.json'); site.origin = 'https://example.org';
  await f.write('data/site.json', site);
  await f.build();
  const updates = await f.read('public/updates.html');
  assert(!updates.includes('No updates yet.'));
  assert(updates.includes('<h2>A &amp; B</h2>'));
  assert(updates.includes('<strong>milestone</strong>'));
  assert(updates.includes('datetime="2026-11-20"'));
  const home = await f.read('public/index.html');
  assert(!home.includes('https://projectsuricate.studio'));
  assert(home.includes('https://example.org/#organization'));
  assert((await f.read('public/robots.txt')).includes('https://example.org/sitemap.xml'));
  const sitemap = await f.read('public/sitemap.xml');
  assert(!sitemap.includes('https://projectsuricate.studio'));
  assert(sitemap.includes('<image:loc>https://example.org/assets/logo.jpg</image:loc>'));
});

test('symlinked output is rejected without touching its target', async t => {
  const f = await fixture(t);
  const target = join(f.directory, 'src/static');
  await symlink(target, join(f.directory, 'public'), process.platform === 'win32' ? 'junction' : 'dir');
  const before = await readFile(join(target, 'style.css'));
  await assert.rejects(f.build(), /never a symlink/);
  assert.deepEqual(await readFile(join(target, 'style.css')), before);
  // Remove the junction only; never recursively traverse its target during teardown.
  await rm(join(f.directory, 'public'));
});
