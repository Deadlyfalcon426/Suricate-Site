import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { rm } from 'node:fs/promises';
import { renderStaff } from './render-staff.mjs';
import { fixture, hashes } from './test-helpers.mjs';
const link = url => ({ platform: 'github', url, title: 'Supplied accessible label' });

test('staff source rendering, ordered roles, escaping, photos and failed-build preservation', async t => {
  const f = await fixture(t);
  const source = { members: [
    { id: 'test-member', name: 'Test Member', roles: ['Artist'], photo: '/assets/staff/no_pfp_available.jpg', socials: [] },
    { id: 'other-member', name: 'Other Member', roles: ['Logistics', 'Sales'], photo: '/assets/staff/no_pfp_available.jpg', socials: [link('https://example.org/profile')] }
  ] };
  const options = { dataPath: join(f.directory, 'data/staff.json'), publicPath: join(f.directory, 'src/static') };
  await f.write('data/staff.json', source);
  const baseline = await renderStaff(options);
  assert(!baseline.includes('<html'));
  assert(!baseline.includes('target='));
  assert(!baseline.includes('staff-section'));
  assert.equal((baseline.match(/class="staff-card"/g) || []).length, 2);
  assert(baseline.includes('alt="Supplied accessible label"'));
  assert(baseline.indexOf('test-member-name') < baseline.indexOf('other-member-name'));
  for (const [roles, expected] of [
    [['Artist'],'Artist'], [['Logistics','Sales'],'Logistics and Sales'],
    [['Co-founder','Artist','Sales'],'Co-founder, Artist, and Sales'],
    [['Co-founder','Artist','Sales','Logistics'],'Co-founder, Artist, Sales, and Logistics']
  ]) {
    const data = structuredClone(source); data.members[0].roles = roles;
    await f.write('data/staff.json', data);
    const html = await renderStaff(options);
    assert(html.includes('<h3 class="staff-roles">' + expected + '</h3>'));
  }
  const escaped = structuredClone(source);
  escaped.members[0].name = `A & B <C> "D" 'E'`;
  escaped.members[0].socials = [link('https://example.org/?a=1&b=2'), link('https://example.org/two')];
  await f.write('data/staff.json', escaped);
  const html = await renderStaff(options);
  assert(html.includes('A &amp; B &lt;C&gt; &quot;D&quot; &#39;E&#39;'));
  assert(html.includes('href="https://example.org/?a=1&amp;b=2"'));
  assert.equal((html.match(/<a /g) || []).length, 3);
  await f.write('data/staff.json', source);
  await f.build();
  const generated = await hashes(join(f.directory, 'public'));
  const invalidCases = [
    [
      'legacy URL string',
      data => { data.members[0].socials = ['https://github.com/person']; },
      /must be an object/
    ],
    [
      'unsupported social platform',
      data => { data.members[0].socials = [{ ...link('https://example.org'), platform: 'unknown' }]; },
      /supported platform/
    ],
    [
      'missing social title',
      data => { data.members[0].socials = [{ platform: 'github', url: 'https://example.org' }]; },
      /must be an object/
    ],
    [
      'empty social title',
      data => { data.members[0].socials = [{ ...link('https://example.org'), title: ' ' }]; },
      /nonempty string/
    ],
    [
      'missing name',
      data => {
        delete data.members[0].name;
      },
      /name must be a nonempty string/
    ],
    [
      'empty name',
      data => {
        data.members[0].name = ' ';
      },
      /name must be a nonempty string/
    ],
    [
      'invalid social URL',
      data => {
        data.members[0].socials = [link('javascript:alert(1)')];
      },
      /socials\[0\]\.url must be an HTTPS URL/
    ],
    [
      'HTTP social URL',
      data => {
        data.members[0].socials = [link('http://example.com')];
      },
      /socials\[0\]\.url must be an HTTPS URL/
    ],
    [
      'missing socials',
      data => {
        delete data.members[0].socials;
      },
      /socials must be an array/
    ],
    [
      'non-array socials',
      data => {
        data.members[0].socials = 'https://example.com';
      },
      /socials must be an array/
    ],
    [
      'placeholder URL',
      data => {
        data.members[0].socials = [link('/index.html')];
      },
      /socials\[0\]\.url must be an HTTPS URL/
    ],
    [
      'duplicate member ID',
      data => {
        data.members[1].id = data.members[0].id;
      },
      /duplicate member ID/
    ],
    ['missing roles', data => { delete data.members[0].roles; }, /roles must be a nonempty array/],
    ['empty roles', data => { data.members[0].roles = []; }, /roles must be a nonempty array/],
    ['non-array roles', data => { data.members[0].roles = 'Artist'; }, /roles must be a nonempty array/],
    ['blank role', data => { data.members[0].roles = [' ']; }, /roles\[0\] must be a nonempty string/],
    ['non-string role', data => { data.members[0].roles = [null]; }, /roles\[0\] must be a nonempty string/],
    ['missing members', data => { delete data.members; }, /members must be an ordered array/],
    ['non-array members', data => { data.members = {}; }, /members must be an ordered array/],
    ['null member', data => { data.members[0] = null; }, /must be an object/],
    [
      'missing photo field',
      data => {
        delete data.members[0].photo;
      },
      /photo must be a JPG/
    ],
    [
      'missing photo file',
      data => {
        data.members[0].photo = '/assets/staff/missing.webp';
      },
      /is missing or outside/
    ],
    [
      'outside photo',
      data => {
        data.members[0].photo = '/assets/logo.jpg';
      },
      /photo must be a JPG/
    ],
    [
      'photo traversal',
      data => {
        data.members[0].photo = '/assets/staff/../logo.jpg';
      },
      /photo must be a JPG/
    ],
    [
      'unsupported photo',
      data => {
        data.members[0].photo = '/assets/staff/person.svg';
      },
      /photo must be a JPG/
    ]
  ];

  invalidCases.push(['null photo', data => {data.members[0].photo = null;}, /photo must be/]);
  for (const [name, mutate, error] of invalidCases) {
    await t.test(name, async () => {
      const data = structuredClone(source); mutate(data);
      await f.write('data/staff.json', data);
      await assert.rejects(f.build(), error);
      assert.deepEqual(await hashes(join(f.directory, 'public')), generated);
    });
  }
  await f.write('data/staff.json', '{');
  await assert.rejects(f.build(), /cannot read valid JSON/);
  assert.deepEqual(await hashes(join(f.directory, 'public')), generated);
  await f.write('data/staff.json', source);
  await rm(join(f.directory, 'src/static/assets/social-logos/github.svg'));
  await assert.rejects(f.build(), /missing SVG asset/);
  assert.deepEqual(await hashes(join(f.directory, 'public')), generated);
});
