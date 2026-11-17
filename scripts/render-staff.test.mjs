import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { execFile } from 'node:child_process';
import { renderStaff, STAFF_START, STAFF_END } from './render-staff.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const run = promisify(execFile);
const link = url => ({ platform: 'github', url, title: 'Supplied accessible label' });

test('staff build and validation preserve the page on errors', async t => {
  const fixture = await mkdtemp(join(tmpdir(), 'suricate-staff-'));
  t.after(() => rm(fixture, { recursive: true, force: true }));
  for (const directory of ['public', 'scripts', 'data']) {
    await cp(join(root, directory), join(fixture, directory), { recursive: true });
  }
  const dataPath = join(fixture, 'data/staff.json');
  const pagePath = join(fixture, 'public/staff.html');
  const options = { dataPath, pagePath, publicPath: join(fixture, 'public') };
  // Controlled fixture: regression cases must not depend on the live roster.
  const source = {
    sections: [
      {
        id: 'test-team',
        title: 'Test team',
        members: [{ id: 'test-member', name: 'Test Member', socials: [], photo: null }]
      },
      {
        id: 'other-team',
        title: 'Other team',
        members: [
          {
            id: 'other-member',
            name: 'Other Member',
            socials: [link('https://example.org/profile')],
            photo: null
          }
        ]
      }
    ]
  };
  await writeFile(dataPath, JSON.stringify(source));
  const baseline = await renderStaff(options);
  await writeFile(pagePath, baseline);
  const build = () => run(process.execPath, ['scripts/build.mjs'], { cwd: fixture });
  const reset = async () => {
    await writeFile(dataPath, JSON.stringify(source));
    await writeFile(pagePath, baseline);
  };

  await t.test('seed roster, bold names, same-tab links, and deterministic build', async () => {
    await build();
    assert.equal(await readFile(pagePath, 'utf8'), baseline);
    const members = source.sections.flatMap(section => section.members);
    const placeholderPhotos = members.filter(member => member.photo === null).length;
    for (const [expression, count] of [
      [/class="staff-section"/g, source.sections.length],
      [/Photo coming soon/g, placeholderPhotos],
      [/class="staff-name"/g, members.length]
    ]) {
      assert.equal([...baseline.matchAll(expression)].length, count);
    }
    const profiles = baseline.split(STAFF_START)[1].split(STAFF_END)[0];
    assert(!profiles.includes('href="/index.html"'));
    assert(!profiles.includes('target='));
    assert(!profiles.includes('aria-label='));
    assert(profiles.includes('<img src="/assets/social-logos/github.svg" alt="Supplied accessible label" width="28" height="28">'));
    assert.equal(
      [...profiles.matchAll(/<a /g)].length,
      members.flatMap(member => member.socials).length
    );
    assert.match(baseline, /\.staff-name[^}]*font-weight: 700/);
    const outputs = await Promise.all(
      ['staff.html', 'sitemap.xml', 'robots.txt'].map(file =>
        readFile(join(fixture, 'public', file), 'utf8')
      )
    );
    await build();
    assert.deepEqual(
      await Promise.all(
        ['staff.html', 'sitemap.xml', 'robots.txt'].map(file =>
          readFile(join(fixture, 'public', file), 'utf8')
        )
      ),
      outputs
    );
  });

  await t.test('real photo, escaped data, and unchanged surrounding HTML', async () => {
    const data = structuredClone(source);
    data.sections[0].title = 'People & <friends>';
    const member = data.sections[0].members[0];
    member.name = `A & B <C> "D" 'E'`;
    member.socials = [link('https://example.com/?a=1&b=2')];
    member.socials[0].title = `A & B <C> "D" 'E'`;
    member.photo = '/assets/staff/co-founders-1.png';
    // A valid 1×1 PNG fixture, kept only in the isolated test directory.
    await writeFile(
      join(fixture, 'public/assets/staff/co-founders-1.png'),
      Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aU1sAAAAASUVORK5CYII=',
        'base64'
      )
    );
    await writeFile(dataPath, JSON.stringify(data));
    await build();
    const html = await readFile(pagePath, 'utf8');
    assert.match(
      html,
      /alt="Portrait of A &amp; B &lt;C&gt; &quot;D&quot; &#39;E&#39;" width="600" height="600" loading="lazy"/
    );
    assert.match(html, /People &amp; &lt;friends&gt;/);
    assert.match(html, /href="https:\/\/example.com\/\?a=1&amp;b=2"/);
    assert(html.includes('<img src="/assets/social-logos/github.svg" alt="A &amp; B &lt;C&gt; &quot;D&quot; &#39;E&#39;" width="28" height="28">'));
    assert.equal(html.split(STAFF_START)[0], baseline.split(STAFF_START)[0]);
    assert.equal(html.split(STAFF_END)[1], baseline.split(STAFF_END)[1]);
    await reset();
  });

  await t.test('appending members and roles, empty roles, and variable social lists', async () => {
    const data = structuredClone(source);
    data.sections[0].members.push({
      id: 'added-member',
      name: 'Added Member',
      socials: [],
      photo: null
    });
    data.sections.push({ id: 'empty-role', title: 'Empty role', members: [] });
    await writeFile(dataPath, JSON.stringify(data));
    await build();
    const html = await readFile(pagePath, 'utf8');
    assert(html.includes('id="added-member-name"'));
    const emptyRole = html.split('aria-labelledby="empty-role-title"')[1].split('</section>')[0];
    assert(emptyRole.includes('<h2 id="empty-role-title">Empty role</h2>'));
    assert(!emptyRole.includes('staff-card'));
    assert.equal((html.match(/class="staff-section"/g) || []).length, data.sections.length);
    assert.equal(
      (html.match(/class="staff-card"/g) || []).length,
      data.sections.flatMap(section => section.members).length
    );
    for (const urls of [
      [],
      ['https://github.com/example'],
      [
        'https://example.com/one',
        'https://example.com/two',
        'https://example.com/three',
        'https://example.com/four'
      ]
    ]) {
      data.sections[0].members[0].socials = urls.map(link);
      await writeFile(dataPath, JSON.stringify(data));
      const rendered = await renderStaff(options);
      const card = rendered.split('<article class="staff-card"')[1].split('</article>')[0];
      assert.equal((card.match(/<a /g) || []).length, urls.length);
      assert.equal(card.includes('class="staff-socials"'), urls.length > 0);
      assert(!card.includes('staff-social-placeholder'));
      let previousPosition = -1;
      for (const url of urls) {
        const position = card.indexOf(`href="${url}"`);
        assert(position > previousPosition);
        previousPosition = position;
      }
    }
    await reset();
  });

  const invalidCases = [
    [
      'legacy URL string',
      data => { data.sections[0].members[0].socials = ['https://github.com/person']; },
      /must be an object/
    ],
    [
      'unsupported social platform',
      data => { data.sections[0].members[0].socials = [{ ...link('https://example.org'), platform: 'unknown' }]; },
      /supported platform/
    ],
    [
      'missing social title',
      data => { data.sections[0].members[0].socials = [{ platform: 'github', url: 'https://example.org' }]; },
      /must be an object/
    ],
    [
      'empty social title',
      data => { data.sections[0].members[0].socials = [{ ...link('https://example.org'), title: ' ' }]; },
      /nonempty string/
    ],
    [
      'missing name',
      data => {
        delete data.sections[0].members[0].name;
      },
      /name must be a nonempty string/
    ],
    [
      'empty name',
      data => {
        data.sections[0].members[0].name = ' ';
      },
      /name must be a nonempty string/
    ],
    [
      'invalid social URL',
      data => {
        data.sections[0].members[0].socials = [link('javascript:alert(1)')];
      },
      /socials\[0\]\.url must be an HTTPS URL/
    ],
    [
      'HTTP social URL',
      data => {
        data.sections[0].members[0].socials = [link('http://example.com')];
      },
      /socials\[0\]\.url must be an HTTPS URL/
    ],
    [
      'missing socials',
      data => {
        delete data.sections[0].members[0].socials;
      },
      /socials must be an array/
    ],
    [
      'non-array socials',
      data => {
        data.sections[0].members[0].socials = 'https://example.com';
      },
      /socials must be an array/
    ],
    [
      'placeholder URL',
      data => {
        data.sections[0].members[0].socials = [link('/index.html')];
      },
      /socials\[0\]\.url must be an HTTPS URL/
    ],
    [
      'duplicate member ID across sections',
      data => {
        data.sections[1].members[0].id = data.sections[0].members[0].id;
      },
      /duplicate member ID/
    ],
    [
      'duplicate section ID',
      data => {
        data.sections[1].id = data.sections[0].id;
      },
      /duplicate section ID/
    ],
    [
      'missing photo field',
      data => {
        delete data.sections[0].members[0].photo;
      },
      /photo must be null/
    ],
    [
      'missing photo file',
      data => {
        data.sections[0].members[0].photo = '/assets/staff/missing.webp';
      },
      /is missing or outside/
    ],
    [
      'outside photo',
      data => {
        data.sections[0].members[0].photo = '/assets/logo.jpg';
      },
      /photo must be null/
    ],
    [
      'photo traversal',
      data => {
        data.sections[0].members[0].photo = '/assets/staff/../logo.jpg';
      },
      /photo must be null/
    ],
    [
      'unsupported photo',
      data => {
        data.sections[0].members[0].photo = '/assets/staff/person.svg';
      },
      /photo must be null/
    ]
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
  await t.test('missing staff icon preserves every generated output', async () => {
    const files = ['index.html', 'animals.html', 'collection.html', 'updates.html',
      'staff.html', 'checkout.html', '404.html', 'sitemap.xml', 'robots.txt'];
    const outputs = () => Promise.all(files.map(file => readFile(join(fixture, 'public', file), 'utf8')));
    const before = await outputs();
    const iconPath = join(fixture, 'public/assets/social-logos/github.svg');
    const icon = await readFile(iconPath);
    await rm(iconPath);
    await assert.rejects(build(), /missing SVG asset for github/);
    assert.deepEqual(await outputs(), before);
    await writeFile(iconPath, icon);
  });
  for (const [name, html] of [
    ['missing', baseline.replace(STAFF_START, '')],
    ['duplicate start', baseline + STAFF_START],
    ['duplicate end', baseline + STAFF_END],
    [
      'reversed',
      baseline
        .replace(STAFF_START, 'MARKER')
        .replace(STAFF_END, STAFF_START)
        .replace('MARKER', STAFF_END)
    ]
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
  for (const pattern of [
    /<div class="announcement">[\s\S]*?<\/div>/,
    /<header>[\s\S]*?<\/header>/,
    /<footer class="site-footer">[\s\S]*?<\/footer>/
  ]) {
    assert.equal(
      staff.match(pattern)[0].replace(' aria-current="page"', ''),
      checkout.match(pattern)[0].replace(' aria-current="page"', '')
    );
  }
  assert(!/data-floating-socials|social-links--floating/.test(staff));
  const { readdir } = await import('node:fs/promises');
  for (const file of (await readdir(join(root, 'public'))).filter(file => file.endsWith('.html'))) {
    const html = await readFile(join(root, 'public', file), 'utf8');
    assert(html.includes('href="/staff.html"'), file + ' needs the shared staff navigation link');
  }
});
