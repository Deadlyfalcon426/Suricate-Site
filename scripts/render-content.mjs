import MarkdownIt from 'markdown-it';
import assert from 'node:assert/strict';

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
   * @param {ReturnType<typeof md.parse>} items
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
 * Validate animal records before they cross the browser boundary.
 * @param {Array<{ id: string, label: string, name: string, description: string }>} animals
 * @returns {void}
 */
export function validateAnimals(animals) {
  records(animals, 'Animals');
  animals.forEach(animal => {
    requiredText(animal.label, 'Animal label');
    requiredText(animal.name, 'Animal name');
    requiredText(animal.description, 'Animal description');
  });
}
/**
 * Validate FAQ questions and Markdown answers.
 * @param {Array<{ question: string, answer: string, open: boolean }>} faqs
 * @returns {void}
 */
export function validateFaqs(faqs) {
  assert(Array.isArray(faqs), 'FAQs must be an ordered array');
  faqs.forEach(faq => {
    requiredText(faq.question, 'FAQ question');
    assert(typeof faq.open === 'boolean', 'FAQ open must be boolean');
    markdown(faq.answer);
  });
}
/**
 * Validate update records and Markdown bodies.
 * @param {Array<{ id: string, title: string, date: string, body: string }>} updates
 * @returns {void}
 */
export function validateUpdates(updates) {
  records(updates, 'Updates');
  updates.forEach(update => {
    requiredText(update.title, 'Update title');
    date(update.date);
    markdown(update.body);
  });
}
