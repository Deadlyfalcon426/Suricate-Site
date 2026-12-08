import { escapeHtml as e } from '../../../scripts/render-socials.mjs';
import { renderUpdates } from '../../../scripts/render-content.mjs';

/**
 * Render the updates page main content.
 * @param {Object} options
 * @param {Object<string, string>} options.copy
 * @param {Object[]} options.updates
 * @returns {string}
 */
export function render({ copy, updates }) {
  return `<main>
      <p class="eyebrow">${e(copy.on_the_lookout)}</p>
      <h1>${e(copy.project_updates)}</h1>
      ${updates.length ? renderUpdates(updates) : `
      <section class="empty" aria-labelledby="empty-title">
        <h2 id="empty-title">${e(copy.no_updates_yet)}</h2>
        <p>${e(copy.future_project_updates_will_appear_here)}</p>
      </section>`}
    </main>`;
}
