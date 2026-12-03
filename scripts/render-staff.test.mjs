import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { rm } from 'node:fs/promises';
import { renderStaff } from './render-staff.mjs';
import { fixture, hashes } from './test-helpers.mjs';
/**
 * Create a social-link fixture with a supplied URL.
 * @param {string} url
 * @returns {{ platform: string, url: string, title: string }}
 */
const link = url => ({ platform: 'github', url, title: 'Supplied accessible label' });

test('staff source rendering, ordered roles, escaping, photos and failed-build preservation', async t => {
  const f = await fixture(t);
  const source = {
    'test-member': { name: 'Test Member', roles: ['Artist'], photo: '/assets/staff/no_pfp_available.jpg', socials: [] },
    'other-member': { name: 'Other Member', roles: ['Logistics', 'Sales'], photo: '/assets/staff/no_pfp_available.jpg', socials: [link('https://example.org/profile')] }
  };
  const options = { dataPath: join(f.directory, 'data/staff.json'), orderPath: join(f.directory, 'data/staff-order.json'), publicPath: join(f.directory, 'src/static') };
  await f.write('data/staff-order.json', ['test-member', 'other-member']);
  await f.write('data/staff.json', source);
  const baseline = await renderStaff(options);
  assert(!baseline.includes('<html'));
  assert(!baseline.includes('target='));
  assert(!baseline.includes('staff-section'));
  assert.equal((baseline.match(/class="staff-card"/g) || []).length, 2);
  assert(baseline.includes('alt="Supplied accessible label"'));
  assert(baseline.indexOf('test-member-name') < baseline.indexOf('other-member-name'));
  await f.write('data/staff.json', Object.fromEntries(Object.entries(source).reverse()));
  assert.equal(await renderStaff(options), baseline);
  await f.write('data/staff-order.json', ['other-member', 'test-member']);
  const reversed = await renderStaff(options);
  assert(reversed.indexOf('other-member-name') < reversed.indexOf('test-member-name'));
  await f.write('data/staff-order.json', ['test-member', 'other-member']);
  for (const [roles, expected] of [
    [['Artist'],'Artist'], [['Logistics','Sales'],'Logistics and Sales'],
    [['Co-founder','Artist','Sales'],'Co-founder, Artist, and Sales'],
    [['Co-founder','Artist','Sales','Logistics'],'Co-founder, Artist, Sales, and Logistics']
  ]) {
    const data = structuredClone(source); data['test-member'].roles = roles;
    await f.write('data/staff.json', data);
    const html = await renderStaff(options);
    assert(html.includes('<h3 class="staff-roles">' + expected + '</h3>'));
  }
  const escaped = structuredClone(source);
  escaped['test-member'].name = `A & B <C> "D" 'E'`;
  escaped['test-member'].socials = [link('https://example.org/?a=1&b=2'), link('https://example.org/two')];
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
      data => { data['test-member'].socials = ['https://github.com/person']; },
      /must be an object/
    ],
    [
      'unsupported social platform',
      data => { data['test-member'].socials = [{ ...link('https://example.org'), platform: 'unknown' }]; },
      /supported platform/
    ],
    [
      'missing social title',
      data => { data['test-member'].socials = [{ platform: 'github', url: 'https://example.org' }]; },
      /must be an object/
    ],
    [
      'empty social title',
      data => { data['test-member'].socials = [{ ...link('https://example.org'), title: ' ' }]; },
      /nonempty string/
    ],
    [
      'missing name',
      data => {
        delete data['test-member'].name;
      },
      /name must be a nonempty string/
    ],
    [
      'empty name',
      data => {
        data['test-member'].name = ' ';
      },
      /name must be a nonempty string/
    ],
    [
      'invalid social URL',
      data => {
        data['test-member'].socials = [link('javascript:alert(1)')];
      },
      /socials\[0\]\.url must be an HTTPS URL/
    ],
    [
      'HTTP social URL',
      data => {
        data['test-member'].socials = [link('http://example.com')];
      },
      /socials\[0\]\.url must be an HTTPS URL/
    ],
    [
      'missing socials',
      data => {
        delete data['test-member'].socials;
      },
      /socials must be an array/
    ],
    [
      'non-array socials',
      data => {
        data['test-member'].socials = 'https://example.com';
      },
      /socials must be an array/
    ],
    [
      'placeholder URL',
      data => {
        data['test-member'].socials = [link('/index.html')];
      },
      /socials\[0\]\.url must be an HTTPS URL/
    ],
    [
      'redundant member ID',
      data => {
        data['other-member'].id = 'other-member';
      },
      /remove the id field/
    ],
    ['missing roles', data => { delete data['test-member'].roles; }, /roles must be a nonempty array/],
    ['empty roles', data => { data['test-member'].roles = []; }, /roles must be a nonempty array/],
    ['non-array roles', data => { data['test-member'].roles = 'Artist'; }, /roles must be a nonempty array/],
    ['blank role', data => { data['test-member'].roles = [' ']; }, /roles\[0\] must be a nonempty string/],
    ['non-string role', data => { data['test-member'].roles = [null]; }, /roles\[0\] must be a nonempty string/],
    ['missing ordered member', data => { delete data['test-member']; }, /unknown staff order ID/],
    ['unordered member', data => { data['new-member'] = data['test-member']; }, /staff order is missing ID/],
    ['null member', data => { data['test-member'] = null; }, /must be an object/],
    [
      'missing photo field',
      data => {
        delete data['test-member'].photo;
      },
      /photo must be a JPG/
    ],
    [
      'missing photo file',
      data => {
        data['test-member'].photo = '/assets/staff/missing.webp';
      },
      /is missing or outside/
    ],
    [
      'outside photo',
      data => {
        data['test-member'].photo = '/assets/logo.jpg';
      },
      /photo must be a JPG/
    ],
    [
      'photo traversal',
      data => {
        data['test-member'].photo = '/assets/staff/../logo.jpg';
      },
      /photo must be a JPG/
    ],
    [
      'unsupported photo',
      data => {
        data['test-member'].photo = '/assets/staff/person.svg';
      },
      /photo must be a JPG/
    ]
  ];

  invalidCases.push(['null photo', data => {data['test-member'].photo = null;}, /photo must be/]);
  for (const [name, mutate, error] of invalidCases) {
    await t.test(name, async () => {
      const data = structuredClone(source); mutate(data);
      await f.write('data/staff.json', data);
      await assert.rejects(f.build(), error);
      assert.deepEqual(await hashes(join(f.directory, 'public')), generated);
    });
  }
  await f.write('data/staff.json', source);
  for (const [order, error] of [
    [null, /staff order must be an array/],
    [{}, /staff order must be an array/],
    [[], /staff order is missing ID/],
    [['test-member'], /staff order is missing ID/],
    [['test-member', 'test-member'], /duplicate staff order ID/],
    [['test-member', 'unknown-member'], /unknown staff order ID/],
    [['Invalid ID'], /must be a lowercase ID/],
    [[null], /must be a lowercase ID/],
    ['{', /cannot read valid JSON/]
  ]) {
    await f.write('data/staff-order.json', order);
    await assert.rejects(f.build(), error);
    assert.deepEqual(await hashes(join(f.directory, 'public')), generated);
  }
  await f.write('data/staff-order.json', ['test-member', 'other-member']);
  for (const invalid of [null, [], { 'Invalid ID': source['test-member'] }]) {
    await f.write('data/staff.json', invalid);
    await assert.rejects(f.build(), /staff data must be an object|unknown staff order ID/);
    assert.deepEqual(await hashes(join(f.directory, 'public')), generated);
  }
  await f.write('data/staff.json', '{');
  await assert.rejects(f.build(), /cannot read valid JSON/);
  assert.deepEqual(await hashes(join(f.directory, 'public')), generated);
  await f.write('data/staff.json', source);
  await rm(join(f.directory, 'src/static/assets/social-logos/github.svg'));
  await assert.rejects(f.build(), /missing SVG asset/);
  assert.deepEqual(await hashes(join(f.directory, 'public')), generated);
});
