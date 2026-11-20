import { escapeHtml as e } from '../../../scripts/render-socials.mjs';

export function render({ copy, profiles }) {
  return `<main class="staff-page">
      <p class="eyebrow">${e(copy.project_suricate)}</p>
      <h1>${e(copy.the_wonderful_staff)}</h1>
      <!-- STAFF PROFILES START -->
${profiles}
<!-- STAFF PROFILES END -->
    </main>`;
}
