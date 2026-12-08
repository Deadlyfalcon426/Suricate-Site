import type { PageContent } from '../types/content.ts';

export function Checkout({ prose }: Pick<PageContent, 'prose'>) {
  return (
    <main>
      <p className="eyebrow">STRIPE SANDBOX</p>
      <h1>Test checkout.</h1>
      <section className="empty" aria-labelledby="test-title">
        <h2 id="test-title">Demo only. No real payment.</h2>
        <div className="prose" dangerouslySetInnerHTML={{ __html: prose['sandbox'] }} />
        <p>
          <a
            className="button"
            style={{
              display: 'inline-block',
              background: '#123b2c',
              color: '#f5f4ec',
              padding: '14px 24px',
              borderRadius: 4,
              textDecoration: 'none'
            }}
            href="https://buy.stripe.com/test_aFabJ180qbYa3JLcGAbEA00"
            rel="noopener noreferrer"
          >
            Open Stripe test checkout
          </a>
        </p>
        <p>
          <span dangerouslySetInnerHTML={{ __html: prose['payment-details'] }} />
        </p>
      </section>
      <section aria-labelledby="testing-title">
        <h2 id="testing-title">How to test</h2>
        <ol>
          <li>Open Stripe test checkout using the button above.</li>
          <li>
            Use Stripe's test Visa number <code>4242 4242 4242 4242</code>, a future expiration
            date, and any three-digit CVC.
          </li>
          <li>
            Use fictional contact information for this test. Follow the hosted checkout to its
            sandbox confirmation.
          </li>
        </ol>
        <p>
          <a href="https://docs.stripe.com/testing" rel="noopener noreferrer">
            Stripe's official testing instructions
          </a>
        </p>
        <p>
          <span dangerouslySetInnerHTML={{ __html: prose['tax'] }} />
        </p>
      </section>
    </main>
  );
}
