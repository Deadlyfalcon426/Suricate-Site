import { escapeHtml as e } from '../../../scripts/render-socials.mjs';

/** @param {{ copy: Record<string, string> }} options @returns {string} */
export function render({ copy }) {
  return `<main class="dashboard">
  <p class="eyebrow">${e(copy.eyebrow)}</p>
  <h1 data-staff-greeting>${e(copy.heading)}</h1>
  <div data-staff-identity hidden>
    <p data-staff-name></p>
    <ul data-staff-roles aria-label="Roles"></ul>
  </div>
  <p>${e(copy.message)}</p>
  <p data-dashboard-status role="status">${e(copy.loading)}</p>
  <a href="/api/auth/login" data-dashboard-login hidden>Login</a>
  <button type="button" data-session-retry hidden>Retry</button>
  <form method="post" action="/api/auth/logout"><button class="button" type="submit">Logout</button></form>
  <noscript><p>${e(copy.noScript)}</p></noscript>
</main>`;
}
