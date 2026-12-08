import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { supportedPlatforms } from './validate-socials.mjs';
import { renderSocials } from './test-helpers.mjs';

const link = { platform: 'github', url: 'https://example.org/profile', title: 'Supplied title' };

test('all supported icons, supplied labels, repeated platforms, and ordering in both opening modes', async () => {
  const platforms = ['discord', 'github', 'instagram', 'linkedin', 'tiktok', 'tumblr', 'youtube'];
  assert.deepEqual(supportedPlatforms, platforms);
  const links = [...platforms, 'github'].map((platform, index) => ({
    platform, url: `https://example.org/${index}`, title: `Custom label ${index}`
  }));
  for (const newTab of [false, true]) {
    const markup = await renderSocials(links, { newTab });
    assert.deepEqual([...markup.matchAll(/data-platform="([^"]+)"/g)].map(match => match[1]), [...platforms, 'github']);
    for (const [index, { platform }] of links.entries()) {
      const anchor = markup.split('\n')[index];
      assert(anchor.includes(`href="https://example.org/${index}"`));
      assert(anchor.includes('class="social-link"'));
      assert(!anchor.includes('aria-label='));
      assert(!anchor.includes(' title='));
      assert(anchor.includes(`<img src="/assets/social-logos/${platform}.svg" alt="Custom label ${index}" width="28" height="28"/>`));
      assert.equal(anchor.includes('target="_blank" rel="noopener noreferrer"'), newTab);
      assert.equal(anchor.includes('target='), newTab);
    }
  }
  assert.equal(await renderSocials([]), '');
});

test('escapes URLs and supplied labels without deriving them from hostnames', async () => {
  const markup = await renderSocials([{ ...link,
    url: `https://example.org/?a=1&b="<x>'`, title: `A & B <C> "D" 'E'`
  }]);
  assert(markup.includes('href="https://example.org/?a=1&amp;b=&quot;&lt;x&gt;&#x27;"'));
  assert(markup.includes('alt="A &amp; B &lt;C&gt; &quot;D&quot; &#x27;E&#x27;"'));
  assert(!markup.includes('aria-label='));
  assert(markup.includes('data-platform="github"'));
});

test('rejects malformed link arrays, legacy entries, invalid fields and URLs', async () => {
  for (const input of [null, {}, 'https://example.org']) {
    await assert.rejects(renderSocials(input), /must be an array/);
  }
  for (const entry of [null, [], 'https://example.org', {}, { ...link, extra: true }]) {
    await assert.rejects(renderSocials([entry]), /must be an object/);
  }
  for (const platform of ['', 'unknown', 'GitHub', '../github', null]) {
    await assert.rejects(renderSocials([{ ...link, platform }]), /supported platform/);
  }
  for (const title of ['', '  ', null, 123]) {
    await assert.rejects(renderSocials([{ ...link, title }]), /nonempty string/);
  }
  for (const key of ['platform', 'url', 'title']) {
    const entry = { ...link };
    delete entry[key];
    await assert.rejects(renderSocials([entry]), /must be an object/);
  }
  for (const url of ['http://example.org', '/index.html', 'javascript:alert(1)',
    ' https://example.org', 'https://example.org/a b', 'https://example.org/\n', 'https://', null, 42]) {
    await assert.rejects(renderSocials([{ ...link, url }]), /HTTPS URL/);
  }
});

test('validates assets under the configured public directory', async t => {
  const publicPath = await mkdtemp(join(tmpdir(), 'suricate-socials-'));
  t.after(() => rm(publicPath, { recursive: true, force: true }));
  await assert.rejects(renderSocials([link], { publicPath }), /missing SVG asset for github/);
});
