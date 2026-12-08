import { escapeHtml as e } from './validate-socials.mjs';

// Inspect maintained, server-rendered main content only, excluding shared chrome.
/**
 * @param {string} main
 * @param {string} origin
 * @returns {string[]}
 */
function images(main, origin) {
  const urls = new Set();
  for (const [, src] of main.matchAll(/<img\b[^>]*\ssrc="([^"]+)"/g)) {
    const raw = src.replace(/&(amp|lt|gt|quot|#39);/g, (_, /** @type {string} */ entity) =>
      (/** @type {Record<string, string>} */ ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" }))[entity]);
    const url = new URL(raw, origin + '/');
    if (url.origin !== origin || !/\.(?:jpe?g|png|webp|avif|gif)$/i.test(url.pathname) ||
        url.pathname.startsWith('/assets/social-logos/') ||
        url.pathname === '/assets/staff/no_pfp_available.jpg') continue;
    url.hash = '';
    urls.add(url.href);
  }
  return [...urls];
}

/**
 * @param {{site: {origin: string}, pages: Array<{path: string, url: string, updated: string, sitemap: boolean}>, mainByPage: Map<string, string>}} options
 * @returns {string}
 */
export function renderSitemap({ site, pages, mainByPage }) {
  const entries = pages.filter(page => page.sitemap).map(page => {
    const main = mainByPage.get(page.path);
    if (main === undefined) throw new Error('Missing rendered main content: ' + page.path);
    const imageEntries = images(main, site.origin).map(url =>
      `    <image:image>\n      <image:loc>${e(url)}</image:loc>\n    </image:image>`);
    return [
      '  <url>',
      `    <loc>${e(site.origin + page.url)}</loc>`,
      `    <lastmod>${page.updated}</lastmod>`,
      ...imageEntries,
      '  </url>'
    ].join('\n');
  });
  return '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n' +
    '        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n' +
    entries.join('\n') + '\n</urlset>\n';
}
