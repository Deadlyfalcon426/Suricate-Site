import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cp, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {promisify} from 'node:util';
import {execFile} from 'node:child_process';
import {renderStaff, STAFF_START, STAFF_END} from './render-staff.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const run = promisify(execFile);

test('staff build and validation preserve the page on errors', async t => {
  const fixture = await mkdtemp(join(tmpdir(), 'suricate-staff-'));
  t.after(() => rm(fixture, {recursive: true, force: true}));
  for (const directory of ['public', 'scripts', 'data']) {
    await cp(join(root, directory), join(fixture, directory), {recursive: true});
  }
  const dataPath = join(fixture, 'data/staff.json');
  const pagePath = join(fixture, 'public/staff.html');
  const options = {dataPath, pagePath, publicPath: join(fixture, 'public')};
  const baseline = await readFile(pagePath, 'utf8');
  const source = JSON.parse(await readFile(dataPath, 'utf8'));
  const build = () => run(process.execPath, ['scripts/build-seo.mjs'], {cwd: fixture});
  const reset = async () => {
    await writeFile(dataPath, JSON.stringify(source));
    await writeFile(pagePath, baseline);
  };

  await t.test('seed roster, bold names, same-tab links, and deterministic build', async () => {
    assert.equal(source.sections.length, 6);
    assert.equal(source.sections.flatMap(section => section.members).length, 12);
    await build();
    assert.equal(await readFile(pagePath, 'utf8'), baseline);
    const members = source.sections.flatMap(section => section.members);
    const placeholderPhotos = members.filter(member => member.photo === null).length;
    const placeholderLinks = members.flatMap(member => [member.social1, member.social2]).filter(url => url === '/index.html').length;
    for (const [expression, count] of [[/class="staff-section"/g, 6], [/Photo coming soon/g, placeholderPhotos], [/class="staff-name"/g, 12], [/class="staff-social-placeholder"/g, placeholderLinks]]) {
      assert.equal([...baseline.matchAll(expression)].length, count);
    }
    const profiles = baseline.split(STAFF_START)[1].split(STAFF_END)[0];
    assert(!profiles.includes('href="/index.html"'));
    assert(!profiles.includes('target='));
    assert.equal([...profiles.matchAll(/src="\/assets\/social-logos\/github.svg"/g)].length, 2);
    assert.equal([...profiles.matchAll(/src="\/assets\/social-logos\/linkedin.svg"/g)].length, 2);
    assert.equal([...profiles.matchAll(/src="\/assets\/social-logos\/instagram.svg"/g)].length, 1);
    assert.match(profiles, /href="https:\/\/github.com\/Deadlyfalcon426" aria-label="Ahsan Mohammed on GitHub"/);
    assert.match(profiles, /src="\/assets\/logo.jpg" alt="Social 1 not provided for Co-founder 1"/);
    assert.match(baseline, /\.staff-name[^}]*font-weight: 700/);
    const outputs = await Promise.all(['staff.html', 'sitemap.xml', 'robots.txt'].map(file => readFile(join(fixture, 'public', file), 'utf8')));
    await build();
    assert.deepEqual(await Promise.all(['staff.html', 'sitemap.xml', 'robots.txt'].map(file => readFile(join(fixture, 'public', file), 'utf8'))), outputs);
  });

  await t.test('platform hostnames select icons without mistaking lookalike domains', async () => {
    for (const [url, icon] of [
      ['https://www.instagram.com/artist', 'instagram'],
      ['https://github.com/developer', 'github'],
      ['https://www.linkedin.com/in/person', 'linkedin'],
      ['https://discord.gg/invite', 'discord'],
      ['https://discord.com/users/123', 'discord'],
      ['https://www.tiktok.com/@artist', 'tiktok'],
      ['https://github.com.example.org/person', null]
    ]) {
      const data = structuredClone(source);
      data.sections[0].members[0].social1 = url;
      await writeFile(dataPath, JSON.stringify(data));
      const html = await renderStaff(options);
      const firstCard = html.split('class="staff-socials">')[1].split('</div>')[0];
      assert(firstCard.includes(`href="${url}"`));
      assert(firstCard.includes(`src="${icon ? '/assets/social-logos/' + icon + '.svg' : '/assets/logo.jpg'}"`));
    }
    await reset();
  });

  await t.test('real photo, escaped data, and unchanged surrounding HTML', async () => {
    const data = structuredClone(source);
    data.sections[0].title = 'People & <friends>';
    const member = data.sections[0].members[0];
    member.name = `A & B <C> "D" 'E'`;
    member.social1 = 'https://example.com/?a=1&b=2';
    member.photo = '/assets/staff/co-founders-1.png';
    // A valid 1×1 PNG fixture, kept only in the isolated test directory.
    await writeFile(join(fixture, 'public/assets/staff/co-founders-1.png'), Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aU1sAAAAASUVORK5CYII=', 'base64'));
    await writeFile(dataPath, JSON.stringify(data));
    await build();
    const html = await readFile(pagePath, 'utf8');
    assert.match(html, /alt="Portrait of A &amp; B &lt;C&gt; &quot;D&quot; &#39;E&#39;" width="600" height="600" loading="lazy"/);
    assert.match(html, /People &amp; &lt;friends&gt;/);
    assert.match(html, /href="https:\/\/example.com\/\?a=1&amp;b=2"/);
    assert.equal(html.split(STAFF_START)[0], baseline.split(STAFF_START)[0]);
    assert.equal(html.split(STAFF_END)[1], baseline.split(STAFF_END)[1]);
    await reset();
  });

  const invalidCases = [
    ['missing name', data => { delete data.sections[0].members[0].name; }, /name must be a nonempty string/],
    ['empty name', data => { data.sections[0].members[0].name = ' '; }, /name must be a nonempty string/],
    ['invalid social URL', data => { data.sections[0].members[0].social1 = 'javascript:alert(1)'; }, /social1 must be an HTTPS URL/],
    ['HTTP social URL', data => { data.sections[0].members[0].social2 = 'http:\/\/example.com'; }, /social2 must be an HTTPS URL/],
    ['missing social', data => { delete data.sections[0].members[0].social2; }, /social2 must be an HTTPS URL/],
    ['duplicate member ID across sections', data => { data.sections[1].members[0].id = data.sections[0].members[0].id; }, /duplicate member ID/],
    ['duplicate section ID', data => { data.sections[1].id = data.sections[0].id; }, /duplicate section ID/],
    ['missing photo field', data => { delete data.sections[0].members[0].photo; }, /photo must be null/],
    ['missing photo file', data => { data.sections[0].members[0].photo = '/assets/staff/missing.webp'; }, /is missing or outside/],
    ['outside photo', data => { data.sections[0].members[0].photo = '/assets/logo.jpg'; }, /photo must be null/],
    ['photo traversal', data => { data.sections[0].members[0].photo = '/assets/staff/../logo.jpg'; }, /photo must be null/],
    ['unsupported photo', data => { data.sections[0].members[0].photo = '/assets/staff/person.svg'; }, /photo must be null/]
  ];
  for (const [name, mutate, error] of invalidCases) {
    await t.test(name + ' leaves staff.html unchanged', async () => {
      const data = structuredClone(source);
      mutate(data);
      await writeFile(dataPath, JSON.stringify(data));
      await assert.rejects(build(), error);
      assert.equal(await readFile(pagePath, 'utf8'), baseline);
      await reset();
    });
  }
  await t.test('malformed JSON leaves staff.html unchanged', async () => {
    await writeFile(dataPath, '{');
    await assert.rejects(build(), /cannot read valid JSON/);
    assert.equal(await readFile(pagePath, 'utf8'), baseline);
    await reset();
  });
  for (const [name, html] of [
    ['missing', baseline.replace(STAFF_START, '')],
    ['duplicate start', baseline + STAFF_START],
    ['duplicate end', baseline + STAFF_END],
    ['reversed', baseline.replace(STAFF_START, 'MARKER').replace(STAFF_END, STAFF_START).replace('MARKER', STAFF_END)]
  ]) {
    await t.test(name + ' markers leave staff.html unchanged', async () => {
      await writeFile(pagePath, html);
      await assert.rejects(build(), /markers|exactly one/);
      assert.equal(await readFile(pagePath, 'utf8'), html);
      await reset();
    });
  }
  assert.equal(await renderStaff(options), baseline);
});

test('shared surrounding layout and staff navigation', async () => {
  const staff = await readFile(join(root, 'public/staff.html'), 'utf8');
  const checkout = await readFile(join(root, 'public/checkout.html'), 'utf8');
  for (const pattern of [/<div class="announcement">[\s\S]*?<\/div>/, /<header>[\s\S]*?<\/header>/, /<footer class="site-footer">[\s\S]*?<\/footer>/]) {
    assert.equal(staff.match(pattern)[0].replace(' aria-current="page"', ''), checkout.match(pattern)[0].replace(' aria-current="page"', ''));
  }
  assert(!/data-floating-socials|social-links--floating/.test(staff));
  const {readdir} = await import('node:fs/promises');
  for (const file of (await readdir(join(root, 'public'))).filter(file => file.endsWith('.html'))) {
    const html = await readFile(join(root, 'public', file), 'utf8');
    assert(html.includes('href="/staff.html"'), file + ' needs the shared staff navigation link');
  }
});
