import { escapeHtml as e } from '../../../scripts/render-socials.mjs';

/**
 * Render the server-error page main content.
 * @param {{copy: Record<string, string>}} options
 * @returns {string}
 */
export function render({ copy }) {
  return `<main>
      <p class="eyebrow">${e(copy.error_code)}</p>
      <h1>${e(copy.heading)}</h1>
      <p>${e(copy.message)}</p>
      <p>
        <a href="/index.html">${e(copy.home_link)}</a>
      </p>
    </main>`;
}
