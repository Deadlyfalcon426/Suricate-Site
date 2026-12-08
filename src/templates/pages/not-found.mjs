import { escapeHtml as e } from '../../../scripts/render-socials.mjs';

/**
 * Render the not-found page main content.
 * @param {Object} options
 * @param {Object<string, string>} options.copy
 * @returns {string}
 */
export function render({ copy }) {
  return `<main>
      <p class="eyebrow">${e(copy.error_404)}</p>
      <h1>${e(copy.page_not_found)}</h1>
      <p>${e(copy.this_page_isn_t_available_the_cart)}</p>
      <p>
        <a href="/index.html">${e(copy.back_to_the_homepage)}</a>
      </p>
    </main>`;
}
