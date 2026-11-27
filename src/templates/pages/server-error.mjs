import { escapeHtml as e } from '../../../scripts/render-socials.mjs';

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
