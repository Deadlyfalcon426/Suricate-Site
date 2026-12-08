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
  for (const source of ['[x](javascript:alert)', '[x](data:text/html,hi)', '[x](/animals)', '![x](/assets/logo.jpg)', '[x](//evil.example)', '[x](../team.html)']) {
    assert.throws(() => markdown(source), /URL|links|images/);
  }
  for (const url of ['/../animals.html', 'https://user:password@example.org', '\\evil', '/animals.html\n']) assert.throws(() => contentUrl(url));
  assert.throws(() => confined(resolve('workspace'), resolve('outside')), /Unsafe workspace path/);
});

test('clean checkout builds deterministically, removes stale output, copies bytes, and never edits sources', async t => {
  const f = await fixture(t);
  const privateRoster = await f.json('data/staff.json');
  const firstMember = Object.values(privateRoster)[0];
  firstMember.privateNotes = 'PRIVATE-ROSTER-CANARY-DO-NOT-PUBLISH';
  await f.write('data/staff.json', privateRoster);
  const sources = {};
  for (const tree of ['src', 'scripts', 'data', 'content']) sources[tree] = await hashes(join(f.directory, tree));
  await assert.rejects(lstat(join(f.directory, 'public')), { code: 'ENOENT' });
  await f.build();
  const output = await hashes(join(f.directory, 'public'));
  const assets = await hashes(join(f.directory, 'src/static'));
  assert(Object.hasOwn(assets, 'tsconfig.json'), 'Browser checking config exists in sources');
  assert(!Object.hasOwn(output, 'tsconfig.json'), 'Browser checking config is not published');
  for (const [path, hash] of Object.entries(assets)) if (path !== 'tsconfig.json' && !path.split('/').some(part => part.startsWith('.'))) assert.equal(output[path], hash, path);
  await f.write('public/stale.html', 'stale output');
  await f.write('public/staff.html', 'old public page');
  await f.write('public/staff/dashboard/index.html', 'stale private dashboard');
  await f.write('public/index.html', 'edited generated content');
  await f.build();
  assert.deepEqual(await hashes(join(f.directory, 'public')), output);
  for (const tree of Object.keys(sources)) assert.deepEqual(await hashes(join(f.directory, tree)), sources[tree]);
  const sitemap = await f.read('public/sitemap.xml');
  assert(!sitemap.includes('/checkout') && !sitemap.includes('/404') && !sitemap.includes('/500'));
  assert(sitemap.includes('xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"'));
  const entries = [...sitemap.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(match => match[1]);
  const pages = (await f.json('data/pages.json')).filter(/** @param {{sitemap: boolean}} page */ page => page.sitemap);
  assert.equal(entries.length, pages.length);
  const staff = await f.json('data/staff.json');
  for (const [index, page] of pages.entries()) {
    assert(entries[index].includes(`<loc>https://projectsuricate.studio${page.url}</loc>`));
    assert(entries[index].includes(`<lastmod>${page.updated}</lastmod>`));
    const expected = page.key === 'home' ? ['/assets/logo.jpg'] : page.key === 'team' ?
      [...new Set((/** @type {string[]} */ (await f.json('data/staff-order.json'))).map(id => staff[id].photo))].filter(photo => !photo.endsWith('/no_pfp_available.jpg')) : [];
    assert.deepEqual([...entries[index].matchAll(/<image:loc>(.*?)<\/image:loc>/g)].map(match => match[1]),
      expected.map(photo => 'https://projectsuricate.studio' + photo));
  }
  assert.equal(Object.keys(output).filter(path => path.endsWith('.html')).length, 8);
  assert(!Object.keys(output).some(path => path !== '_routes.json' && /(?:\.json|\.md|\.mjs)$/.test(path)));
  assert(Object.hasOwn(output, 'team.html'));
  assert(!Object.hasOwn(output, 'staff.html'));
  const team = await f.read('public/team.html');
  assert(team.includes('<title>Team | Project Suricate</title>'));
  assert(team.includes('<h1>The Wonderful Team</h1>'));
  assert(team.includes('content="Project Suricate team page."'));
  const { origin } = await f.json('data/site.json');
  assert(team.includes(`rel="canonical" href="${origin}/team"`));
  assert(sitemap.includes(`<loc>${origin}/team</loc>`));
  assert(!entries.some(entry => /<loc>https:\/\/projectsuricate\.studio\/staff(?:[\/<])/.test(entry)));
  const dashboardModule = await f.read('.suricate-generated/dashboard.js');
  assert(dashboardModule.includes('Under development'));
  assert(!Object.keys(output).some(path => path.includes('dashboard') && !/\.(css|js)$/.test(path)));
  const roster = await f.json('data/staff.json');
  for (const path of Object.keys(output).filter(path => /\.(html|js)$/.test(path))) {
    const text = await f.read('public/' + path);
    assert(!/staffUID|SESSION_SECRET|DISCORD_CLIENT_SECRET|src\/server\/|data\/staff\.json/.test(text), path);
    assert(!text.includes('PRIVATE-ROSTER-CANARY-DO-NOT-PUBLISH'), path);
    for (const member of Object.values(roster)) if (member.UID) assert(!text.includes(member.UID), path);
  }
  const serialized = team.match(/<script id="page-data" type="application\/json">([\s\S]*?)<\/script>/);
  assert(serialized, 'Team includes its public hydration data');
  const payload = JSON.parse(serialized[1]);
  for (const person of payload.content.profiles) {
    assert.deepEqual(Object.keys(person).sort(), ['id', 'name', 'photo', 'roles', 'socials']);
  }
  for (const member of Object.values(roster)) {
    if (member.UID) assert(!dashboardModule.includes(member.UID));
    assert(!dashboardModule.includes(member.name));
  }
  for (const path of Object.keys(output).filter(path => path.endsWith('.html'))) {
    const html = await f.read('public/' + path);
    const link = html.match(/<a\b[^>]*href="\/team\.html"[^>]*>Team<\/a>/g) || [];
    assert.equal(link.length, 1, path);
    assert.equal(link[0].includes('aria-current="page"'), path === 'team.html', path);
    assert(!html.includes('href="/staff.html"'), path);
  }
  assert.deepEqual((await f.read('public/_redirects')).trim().split(/\r?\n/), ['/staff /team 301', '/staff.html /team 301']);
  const routes = await f.json('public/_routes.json');
  assert.deepEqual(routes, {
    version: 1,
    include: ['/*'],
    exclude: ['/staff', '/staff.html', '/team', '/team.html']
  });
  assert(!routes.exclude.some(path => '/staff/dashboard' === path));
});

test('malformed content and staged validation failures preserve all prior output', async t => {
  const f = await fixture(t);
  await f.build();
  const baseline = await hashes(join(f.directory, 'public'));
  /** @type {Array<[string, (data: any) => any, RegExp]>} */
  const cases = [
    ['data/animals.json', () => '{', /valid JSON/],
    ['data/animals.json', data => { data[1].id = data[0].id; return data; }, /duplicate ID/],
    ['data/animals.json', data => { data.pop(); return data; }, /20 animals/],
    ['data/animals.json', data => { data[0].name = ''; return data; }, /nonempty/],
    ['data/animals.json', data => { data[0].id = 'navigation'; return data; }, /Duplicate HTML ID/],
    ['data/pages.json', data => { data[0].path = '../index.html'; return data; }, /unsafe page/],
    ['data/pages.json', data => { data.at(-1).sitemap = true; return data; }, /noindex/],
    ['data/pages.json', data => { data.at(-1).delivery = 'static'; return data; }, /Function-served/],
    ['data/pages.json', data => { data[0].updated = '2026-02-30'; return data; }, /date/],
    ['data/pages.json', data => { data[0].styles.push('/missing.css'); return data; }, /Missing local/],
    ['data/pages.json', data => { data[3].sitemap = true; return data; }, /noindex/],
    ['data/pages.json', /** @param {Array<{key: string, sitemap: boolean}>} data */ data => {
      const page = data.find(page => page.key === 'server-error');
      assert(page); page.sitemap = true; return data;
    }, /noindex/],
    ['data/pages.json', data => { data[0].styles.push('../style.css'); return data; }, /Unsafe resource/],
    ['data/faqs.json', data => { data[0].answer = '[oops](/missing.html)'; return data; }, /Missing local/],
    ['data/faqs.json', data => { data[0].answer = '[oops](/api/private)'; return data; }, /Content links/],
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
  for (const path of ['secret.json', 'nested/_routes.json', 'source.tsx']) {
    await f.write('src/static/' + path, '{}');
    await assert.rejects(f.build(), /Source file leaked/);
    assert.deepEqual(await hashes(join(f.directory, 'public')), baseline);
    await rm(join(f.directory, 'src/static', path));
  }
});

test('updates remain on the existing page and production URL comes from site data', async t => {
  const f = await fixture(t);
  await f.build();
  assert((await f.read('public/updates.html')).includes('No updates yet.'));
  await f.write('content/updates.json', [{ id: 'first-update', title: 'A & B', date: '2026-11-20', bodyFile: 'updates/first.md' }]);
  await f.write('content/updates/first.md', 'A **milestone**.\n\n[Meet the team](/team.html).');
  const site = await f.json('data/site.json'); site.origin = 'https://example.org';
  await f.write('data/site.json', site);
  await f.build();
  const updates = await f.read('public/updates.html');
  assert(!updates.includes('No updates yet.'));
  assert(updates.includes('<h2>A &amp; B</h2>'));
  assert(updates.includes('<strong>milestone</strong>'));
  assert.match(updates, /datetime="2026-11-20"/i);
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
