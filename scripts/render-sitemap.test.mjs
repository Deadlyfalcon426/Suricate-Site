import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderSitemap } from './render-sitemap.mjs';

test('sitemap discovers page images, deduplicates URLs, escapes XML and omits irrelevant assets', () => {
  const site = { origin: 'https://example.org' };
  const pages = [
    { path: 'team.html', url: '/team', updated: '2026-11-18', sitemap: true },
    { path: 'checkout.html', url: '/checkout', updated: '2026-11-17', sitemap: false },
    { path: 'staff/dashboard', url: '/staff/dashboard', updated: '2026-12-08', sitemap: false }
  ];
  const mainByPage = new Map([['team.html', `<main>
    <img src="/assets/staff/new-person.webp">
    <img class="portrait" src="assets/staff/new-person.webp">
    <img src="/assets/staff/another-person.avif?v=1&amp;size=600">
    <img src="/assets/staff/no_pfp_available.jpg">
    <img src="/assets/social-logos/instagram.svg">
    <img src="https://external.example/photo.jpg">
  </main>`], ['staff/dashboard', '<main><img src="/assets/private-dashboard-only.jpg"></main>']]);
  const xml = renderSitemap({ site, pages, mainByPage });
  assert.equal((xml.match(/<image:image>/g) || []).length, 2);
  assert(xml.includes('<image:loc>https://example.org/assets/staff/new-person.webp</image:loc>'));
  assert(xml.includes('<image:loc>https://example.org/assets/staff/another-person.avif?v=1&amp;size=600</image:loc>'));
  for (const excluded of ['no_pfp_available', 'social-logos', 'external.example', '/checkout', '/staff/dashboard', 'private-dashboard-only']) assert(!xml.includes(excluded));
});
