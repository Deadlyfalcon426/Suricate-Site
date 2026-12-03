import { escapeHtml as e } from '../../../scripts/render-socials.mjs';

/**
 * Render the collection page main content.
 * @param {Object} options
 * @param {Object<string, string>} options.copy
 * @returns {string}
 */
export function render({ copy }) {
  return `<main>
      <p class="eyebrow">${e(copy.made_for_animal_people)}</p>
      <h1>${e(copy.clothing)}</h1>
      <section class="empty" aria-labelledby="coming-soon-title">
        <p class="eyebrow">${e(copy.good_things_are_growing)}</p>
        <h2 id="coming-soon-title">${e(copy.coming_soon)}</h2>
        <p>${e(copy.we_re_getting_our_wildlife_inspired_tees)}</p>
        <p>${e(copy.real_sales_are_not_open_yet_the)}</p>
        <p>
          <a href="/updates.html">${e(copy.follow_project_updates)}</a>
        </p>
      </section>
      <p>
        <a href="/animals.html">${e(copy.meet_the_animals_behind_the_project)}</a>
      </p>
    </main>`;
}
