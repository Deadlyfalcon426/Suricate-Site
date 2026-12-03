import MarkdownIt from 'markdown-it';
import assert from 'node:assert/strict';
import { escapeHtml as e } from './render-socials.mjs';

const md = new MarkdownIt('commonmark', { html: false });
// Reject unsupported destinations instead of silently publishing broken Markdown links.
/**
 * Validate a Markdown link destination, throwing for unsupported URLs.
 * @param {*} value
 * @returns {void}
 */
export function contentUrl(value) {
  assert(typeof value === 'string' && value.length > 0 && !/[\s\\\u0000-\u001f]/.test(value), 'Invalid content URL');
  if (/^https:\/\//.test(value)) {
    const url = new URL(value);
    assert(url.hostname && !url.username && !url.password, 'Invalid HTTPS URL');
    return;
  }
  assert(/^#[a-zA-Z][\w-]*$/.test(value) ||
    /^\/(?!\/)(?:[\w-]+\/)*[\w-]+\.html(?:#[\w-]+)?$/.test(value),
  'Content links must use HTTPS, an anchor, or an explicit .html path');
}
/**
 * Validate Markdown tokens and render them with raw HTML disabled.
 * @param {string} source
 * @param {boolean} inline
 * @returns {string}
 */
function parse(source, inline) {
  assert(typeof source === 'string' && source.trim(), 'Markdown must be nonempty');
  const tokens = inline ? md.parseInline(source, {}) : md.parse(source, {});
  /**
   * Recursively reject unsafe links and images in Markdown tokens.
   * @param {Object[]} items
   * @returns {void}
   */
  function validate(items) {
    for (const token of items) {
      if (token.type === 'text') {
        // markdown-it leaves rejected protocols as literal source. Catch those too.
        assert(!/!?\[[^\]]*\]\(\s*(?:javascript|data|vbscript):/i.test(token.content), 'Unsafe Markdown URL');
      }
      if (token.type === 'image') throw new Error('Markdown images belong in static assets and page templates');
      if (token.type === 'link_open') contentUrl(token.attrGet('href'));
      if (token.children) validate(token.children);
    }
  }
  validate(tokens);
  return md.renderer.render(tokens, md.options, {});
}
/**
 * Render validated block Markdown.
 * @param {string} source
 * @returns {string}
 */
export const markdown = source => parse(source, false).trim();
/**
 * Render validated inline Markdown.
 * @param {string} source
 * @returns {string}
 */
export const markdownInline = source => parse(source, true).trim();

/**
 * Require an ordered record array with unique, valid IDs.
 * @param {*} value
 * @param {string} label
 * @returns {void}
 */
export function records(value, label) {
  assert(Array.isArray(value), `${label} must be an ordered array`);
  const ids = new Set();
  for (const record of value) {
    assert(record && typeof record === 'object' && !Array.isArray(record), `${label}: invalid record`);
    assert(typeof record.id === 'string' && /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(record.id), `${label}: invalid ID`);
    assert(!ids.has(record.id), `${label}: duplicate ID ${record.id}`);
    ids.add(record.id);
  }
}
/**
 * Require nonempty text, using the label in validation errors.
 * @param {*} value
 * @param {string} label
 * @returns {void}
 */
export function requiredText(value, label) {
  assert(typeof value === 'string' && value.trim(), `${label} must be a nonempty string`);
}
/**
 * Require a real calendar date in YYYY-MM-DD format.
 * @param {*} value
 * @returns {void}
 */
export function date(value) {
  assert(typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    new Date(value + 'T00:00:00Z').toISOString().slice(0, 10) === value, 'Invalid maintained date');
}
/**
 * Validate animal records and render their cards.
 * @param {Array<{ id: string, label: string, name: string, description: string }>} animals
 * @returns {string}
 */
export function renderAnimals(animals) {
  records(animals, 'Animals');
  return animals.map(animal => {
    for (const key of ['label', 'name', 'description']) requiredText(animal[key], `Animal ${key}`);
    return `        <article class="card" id="${e(animal.id)}">
          <span class="number">${e(animal.label)}</span>
          <h2>${e(animal.name)}</h2>
          <p>${e(animal.description)}</p>
        </article>`;
  }).join('\n');
}
/**
 * Render FAQ questions and validated Markdown answers.
 * @param {Array<{ question: string, answer: string, open: boolean }>} faqs
 * @returns {string}
 */
export function renderFaqs(faqs) {
  assert(Array.isArray(faqs), 'FAQs must be an ordered array');
  return faqs.map(faq => {
    requiredText(faq.question, 'FAQ question');
    assert(typeof faq.open === 'boolean', 'FAQ open must be boolean');
    return `          <details${faq.open ? ' open' : ''}>
            <summary>${e(faq.question)}</summary>
            ${markdown(faq.answer)}
          </details>`;
  }).join('\n');
}
/**
 * Validate update records and render their Markdown bodies.
 * @param {Array<{ id: string, title: string, date: string, body: string }>} updates
 * @returns {string}
 */
export function renderUpdates(updates) {
  records(updates, 'Updates');
  return updates.map(update => {
    requiredText(update.title, 'Update title');
    date(update.date);
    return `<article id="${e(update.id)}">
        <h2>${e(update.title)}</h2>
        <time datetime="${update.date}">${update.date}</time>
        ${markdown(update.body)}
      </article>`;
  }).join('\n');
}
