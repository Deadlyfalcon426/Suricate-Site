import { escapeHtml as e } from '../../../scripts/render-socials.mjs';
import { markdown, markdownInline } from '../../../scripts/render-content.mjs';
import { renderFaqs } from '../../../scripts/render-content.mjs';

/**
 * Render the home page main content.
 * @param {Object} options
 * @param {Object<string, string>} options.copy
 * @param {Object<string, string>} options.prose
 * @param {Object[]} options.faqs
 * @returns {string}
 */
export function render({ copy, prose, faqs }) {
  return `<main>
      <section class="hero">
        <div class="hero-copy">
          <p class="eyebrow"><span class="live-dot"></span> ${e(copy.on_the_lookout_for_a_wilder_world)}</p>
          <h1>${e(copy.wear_something)}<br>${e(copy.worth)} <em>${e(copy.protecting)}</em></h1>
          <p class="intro">${markdownInline(prose["hero"])}</p>
          <div class="hero-actions">
            <a href="/collection.html" class="button dark">${e(copy.clothing_coming_soon)} <span>↗</span></a>
            <a href="#mission" class="text-link">${e(copy.meet_the_mission)}</a>
          </div>
          <div class="hero-note">
            <span class="asterisk">✳</span>
            <p>${e(copy.made_for_animal_people)}<br>${e(copy.and_people_who_want_to_make_a)}</p>
          </div>
        </div>
        <div class="hero-art">
          <div class="art-top">
            <span>${e(copy.the_lookout_club)}</span>
            <span>${e(copy.est_for_the_wild)}</span>
          </div>
          <div class="orbit"></div>
          <img class="mascot" src="assets/logo.jpg" fetchpriority="high" decoding="async" alt="Project Suricate's bright green meerkat lookout wearing a helmet">
          <span class="art-word">${e(copy.stay_wild)}</span>
          <div class="art-bottom">
            <span>${e(copy.project_suricate)}</span>
            <span>${e(copy.always_on_watch)}</span>
          </div>
          <div class="pledge-stamp">
            <strong>${e(copy.stat_50)}</strong>
            <span>${e(copy.of_net_profits)}<br>${e(copy.pledged_to_conservation)}</span>
          </div>
        </div>
      </section>
      <div class="ticker" aria-label="Wear the change. Protect the wild. Stand for something."><span>${e(copy.wear_the_change)}</span> ✳ <span>${e(copy.protect_the_wild)}</span> ✳ <span>${e(copy.stand_for_something)}</span> ✳ <span>${e(copy.stay_on_the_lookout)}</span></div>
      <section id="mission" class="mission">
        <div class="mission-art">
          <img src="assets/logo.jpg" loading="lazy" decoding="async" alt="Suricate lookout logo">
          <span>${e(copy.small_creature)}<br>${e(copy.big_lookout_energy)}</span>
        </div>
        <div class="mission-copy">
          <p class="eyebrow">${e(copy.stat_01_more_than_a_name)}</p>
          <h2>${e(copy.every_group)}<br>${e(copy.needs_a_lookout)}</h2>
          ${markdown(prose.mission)}
          <a class="text-link" href="#impact">${e(copy.see_what_we_re_working_toward)}</a>
        </div>
      </section>
      <section id="impact" class="section impact">
        <div class="section-heading">
          <div>
            <p class="eyebrow">${e(copy.stat_02_the_big_picture)}</p>
            <h2>${e(copy.a_little_label)}<br>${e(copy.a_10_000_ambition)}</h2>
          </div>
          <p>${markdownInline(prose["impact"])}</p>
        </div>
        <div class="impact-stats">
          <div>
            <strong>${e(copy.stat_50_2)}<span>%</span></strong>
            <p>${e(copy.of_net_profits_pledged_to_conservation)}</p>
          </div>
          <div>
            <strong>${e(copy.stat_4)}</strong>
            <p>${e(copy.planned_conservation_recipients)}</p>
          </div>
          <div>
            <strong>${e(copy.stat_10)}<span>${e(copy.k)}</span></strong>
            <p>${e(copy.total_donation_goal_not_funds_raised)}</p>
          </div>
        </div>
        <div class="charity-grid">
          <article>
            <span>${e(copy.stat_01_forests)}</span>
            <h3>${e(copy.rainforest_trust)}</h3>
            <p>${e(copy.planned_donation_goal)}</p>
            <strong>${e(copy.stat_3_000)}</strong>
          </article>
          <article>
            <span>${e(copy.stat_02_biodiversity)}</span>
            <h3>${e(copy.center_for_biological_diversity)}</h3>
            <p>${e(copy.planned_donation_goal)}</p>
            <strong>${e(copy.stat_3_000)}</strong>
          </article>
          <article>
            <span>${e(copy.stat_03_native_habitats)}</span>
            <h3>${e(copy.wild_ones)}</h3>
            <p>${e(copy.planned_donation_goal)}</p>
            <strong>${e(copy.stat_2_000)}</strong>
          </article>
          <article>
            <span>${e(copy.stat_04_close_to_home)}</span>
            <h3>${e(copy.conserve_wildlife_foundation_of_new_jersey)}</h3>
            <p>${e(copy.planned_donation_goal)}</p>
            <strong>${e(copy.stat_2_000)}</strong>
          </article>
        </div>
      </section>
      <section id="transparency" class="transparency">
        <div>
          <p class="eyebrow">${e(copy.stat_03_no_guesswork)}</p>
          <h2>${e(copy.a_good_cause_deserves)}<br>${e(copy.an_open_book)}</h2>
          <p>${markdownInline(prose["transparency"])}</p>
          <div class="report-status"><span class="live-dot"></span> ${e(copy.financial_reports_not_published_yet)}</div>
        </div>
        <div class="faq">
${renderFaqs(faqs)}
          </div>
      </section>
      <section id="explore-project" class="section">
        <p class="eyebrow">${e(copy.get_to_know_project_suricate)}</p>
        <h2>${e(copy.meet_the_animals)}<br>${e(copy.follow_the_project)}</h2>
        <p>${markdownInline(prose["explore"])}</p>
        <p><a class="text-link" href="/animals.html">${e(copy.meet_all_20_animals)}</a> · <a class="text-link" href="/updates.html">${e(copy.project_updates)}</a></p>
      </section>
      <section class="closing">
        <span class="eyebrow">${e(copy.good_things_are_growing)}</span>
        <h2>${e(copy.the_future_looks)}<br>${e(copy.better)} <em>${e(copy.wild)}</em></h2>
        <a href="/collection.html" class="button dark">${e(copy.clothing_coming_soon_2)}</a>
      </section>
    </main>`;
}
