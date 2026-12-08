import { escapeHtml as e } from '../../../scripts/render-socials.mjs';
import { renderAnimals } from '../../../scripts/render-content.mjs';

/**
 * Render the animals page main content.
 * @param {Object} options
 * @param {Object<string, string>} options.copy
 * @param {Object[]} options.animals
 * @returns {string}
 */
export function render({ copy, animals }) {
  return `<main>
      <p class="eyebrow">${e(copy.meet_the_wildlife)}</p>
      <h1>${e(copy.twenty_animals)}<br>${e(copy.a_world_worth_protecting)}</h1>
      <p class="intro">${e(copy.meet_project_suricate_s_20_muses_at)}</p>
      <p class="note">${e(copy.some_entries_describe_groups_rather_than_a)}</p>
      <!-- i dont like the above line, maybe we can fix it later -->
      <section class="grid" aria-label="The 20 animals in the design plan">
        ${renderAnimals(animals)}
      </section>
      <p class="note">${e(copy.various_sources_consulted)}</p>
    </main>`;
}
