import { stat } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const supportedPlatforms = Object.freeze([
  'discord', 'github', 'instagram', 'linkedin', 'tiktok', 'tumblr', 'youtube'
]);
const publicDirectory = fileURLToPath(new URL('../src/static/', import.meta.url));

/**
 * Escape text for HTML content and quoted attributes.
 * @param {string} value
 * @returns {string}
 */
export function escapeHtml(value) {
  return value.replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);
}

/**
 * Throw a social-link validation error when the condition is falsy.
 * @param {*} condition
 * @param {string} message
 * @returns {void}
 */
function requireValue(condition, message) {
  if (!condition) throw new Error('Social links: ' + message);
}

// Validate every link and referenced asset before returning any markup.
/**
 * Validate social links and icon assets before returning anchor markup.
 * @param {Array<{ platform: string, url: string, title: string }>} links
 * @param {Object} [options]
 * @param {string} [options.publicPath] - Asset root; defaults to src/static.
 * @param {boolean} [options.newTab=false]
 * @param {string} [options.label="socials"]
 * @returns {Promise<string>}
 */
export async function renderSocials(links, {
  publicPath = publicDirectory,
  newTab = false,
  label = 'socials'
} = {}) {
  requireValue(Array.isArray(links), label + ' must be an array.');
  requireValue(typeof newTab === 'boolean', 'newTab must be a boolean.');
  for (const [index, link] of links.entries()) {
    const field = `${label}[${index}]`;
    requireValue(link !== null && typeof link === 'object' && !Array.isArray(link) &&
      Object.keys(link).length === 3 && ['platform', 'url', 'title'].every(key => Object.hasOwn(link, key)),
    field + ' must be an object with platform, url, and title only.');
    requireValue(supportedPlatforms.includes(link.platform), field + '.platform must be a supported platform.');
    requireValue(typeof link.title === 'string' && link.title.trim().length > 0,
      field + '.title must be a nonempty string.');
    let url;
    try { url = new URL(link.url); } catch { /* Report the field below. */ }
    requireValue(typeof link.url === 'string' && link.url === link.url.trim() &&
      /^https:\/\//i.test(link.url) && url?.protocol === 'https:' && Boolean(url.hostname) &&
      !/[\u0000-\u0020\u007f]/.test(link.url), field + '.url must be an HTTPS URL.');
  }
  for (const platform of new Set(links.map(link => link.platform))) {
    const icon = resolve(publicPath, 'assets/social-logos', platform + '.svg');
    try {
      requireValue((await stat(icon)).isFile(), icon + ' must be a file.');
    } catch (error) {
      throw new Error(`Social links: missing SVG asset for ${platform}: ${icon}: ${error.message}`);
    }
  }
  return links.map(({ platform, url, title }) =>
    `<a class="social-link" data-platform="${platform}" href="${escapeHtml(url)}"${newTab ? ' target="_blank" rel="noopener noreferrer"' : ''}><img src="/assets/social-logos/${platform}.svg" alt="${escapeHtml(title)}" width="28" height="28"></a>`
  ).join('\n');
}
