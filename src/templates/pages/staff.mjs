import { escapeHtml as e } from '../../../scripts/render-socials.mjs';

/**
 * Render the staff page main content.
 * @param {Object} options
 * @param {Object<string, string>} options.copy
 * @param {string} options.profiles
 * @returns {string}
 */
export function render({ copy, profiles }) {
  return `<main class="staff-page">
      <p class="eyebrow">${e(copy.project_suricate)}</p>
      <h1>${e(copy.the_wonderful_staff)}</h1>
      <!-- STAFF PROFILES START -->
${profiles}
<!-- STAFF PROFILES END -->
    </main>`;
}
