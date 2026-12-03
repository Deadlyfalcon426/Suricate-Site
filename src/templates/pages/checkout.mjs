import { escapeHtml as e } from '../../../scripts/render-socials.mjs';
import { markdown, markdownInline } from '../../../scripts/render-content.mjs';

/**
 * Render the checkout page main content.
 * @param {Object} options
 * @param {Object<string, string>} options.copy
 * @param {Object<string, string>} options.prose
 * @returns {string}
 */
export function render({ copy, prose }) {
  return `<main>
      <p class="eyebrow">${e(copy.stripe_sandbox)}</p>
      <h1>${e(copy.test_checkout)}</h1>
      <section class="empty" aria-labelledby="test-title">
        <h2 id="test-title">${e(copy.demo_only_no_real_payment)}</h2>
        ${markdown(prose.sandbox)}
        <p>
          <a class="button" style="display:inline-block;background:#123b2c;color:#f5f4ec;padding:14px 24px;border-radius:4px;text-decoration:none" href="https://buy.stripe.com/test_aFabJ180qbYa3JLcGAbEA00" rel="noopener noreferrer">${e(copy.open_stripe_test_checkout)}</a>
        </p>
        <p>${markdownInline(prose["payment-details"])}</p>
      </section>
      <section aria-labelledby="testing-title">
        <h2 id="testing-title">${e(copy.how_to_test)}</h2>
        <ol>
          <li>${e(copy.open_stripe_test_checkout_using_the_button)}</li>
          <li>${e(copy.use_stripe_s_test_visa_number)} <code>${e(copy.stat_4242_4242_4242_4242)}</code>${e(copy.a_future_expiration_date_and_any_three)}</li>
          <li>${e(copy.use_fictional_contact_information_for_this_test)}</li>
        </ol>
        <p>
          <a href="https://docs.stripe.com/testing" rel="noopener noreferrer">${e(copy.stripe_s_official_testing_instructions)}</a>
        </p>
        <p>${markdownInline(prose["tax"])}</p>
      </section>
    </main>`;
}
