import type { PageContent } from '../types/content.ts';

export function Home({ prose, faqs }: Pick<PageContent, 'prose' | 'faqs'>) {
  return (
    <main>
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">
            <span className="live-dot"></span> ON THE LOOKOUT FOR A WILDER WORLD
          </p>
          <h1>
            Wear something
            <br />
            worth <em>protecting.</em>
          </h1>
          <p className="intro">
            <span dangerouslySetInnerHTML={{ __html: prose['hero'] }} />
          </p>
          <div className="hero-actions">
            <a href="/collection.html" className="button dark">
              Clothing — coming soon <span>↗</span>
            </a>
            <a href="#mission" className="text-link">
              Meet the mission ↓
            </a>
          </div>
          <div className="hero-note">
            <span className="asterisk">✳</span>
            <p>
              Made for animal people.
              <br />
              And people who want to make a difference.
            </p>
          </div>
        </div>
        <div className="hero-art">
          <div className="art-top">
            <span>THE LOOKOUT CLUB</span>
            <span>EST. FOR THE WILD</span>
          </div>
          <div className="orbit"></div>
          <img
            className="mascot"
            src="assets/logo.jpg"
            fetchPriority="high"
            decoding="async"
            alt="Project Suricate's bright green meerkat lookout wearing a helmet"
          />
          <span className="art-word">STAY WILD.</span>
          <div className="art-bottom">
            <span>PROJECT SURICATE</span>
            <span>ALWAYS ON WATCH ↗</span>
          </div>
          <div className="pledge-stamp">
            <strong>50%</strong>
            <span>
              OF NET PROFITS
              <br />
              PLEDGED TO CONSERVATION
            </span>
          </div>
        </div>
      </section>
      <div className="ticker" aria-label="Wear the change. Protect the wild. Stand for something.">
        <span>WEAR THE CHANGE</span> ✳ <span>PROTECT THE WILD</span> ✳{' '}
        <span>STAND FOR SOMETHING</span> ✳ <span>STAY ON THE LOOKOUT</span>
      </div>
      <section id="mission" className="mission">
        <div className="mission-art">
          <img src="assets/logo.jpg" loading="lazy" decoding="async" alt="Suricate lookout logo" />
          <span>
            SMALL CREATURE.
            <br />
            BIG LOOKOUT ENERGY.
          </span>
        </div>
        <div className="mission-copy">
          <p className="eyebrow">01 / MORE THAN A NAME</p>
          <h2>
            Every group
            <br />
            needs a lookout.
          </h2>
          <div className="prose" dangerouslySetInnerHTML={{ __html: prose['mission'] }} />
          <a className="text-link" href="#impact">
            See what we're working toward ↗
          </a>
        </div>
      </section>
      <section id="impact" className="section impact">
        <div className="section-heading">
          <div>
            <p className="eyebrow">02 / THE BIG PICTURE</p>
            <h2>
              A little label.
              <br />A $10,000 ambition.
            </h2>
          </div>
          <p>
            <span dangerouslySetInnerHTML={{ __html: prose['impact'] }} />
          </p>
        </div>
        <div className="impact-stats">
          <div>
            <strong>
              50<span>%</span>
            </strong>
            <p>of net profits pledged to conservation</p>
          </div>
          <div>
            <strong>4</strong>
            <p>planned conservation recipients</p>
          </div>
          <div>
            <strong>
              $10<span>K</span>
            </strong>
            <p>total donation goal — not funds raised</p>
          </div>
        </div>
        <div className="charity-grid">
          <article>
            <span>01 / FORESTS</span>
            <h3>Rainforest Trust</h3>
            <p>Planned donation goal</p>
            <strong>$3,000</strong>
          </article>
          <article>
            <span>02 / BIODIVERSITY</span>
            <h3>Center for Biological Diversity</h3>
            <p>Planned donation goal</p>
            <strong>$3,000</strong>
          </article>
          <article>
            <span>03 / NATIVE HABITATS</span>
            <h3>Wild Ones</h3>
            <p>Planned donation goal</p>
            <strong>$2,000</strong>
          </article>
          <article>
            <span>04 / CLOSE TO HOME</span>
            <h3>Conserve Wildlife Foundation of New Jersey</h3>
            <p>Planned donation goal</p>
            <strong>$2,000</strong>
          </article>
        </div>
      </section>
      <section id="transparency" className="transparency">
        <div>
          <p className="eyebrow">03 / NO GUESSWORK</p>
          <h2>
            A good cause deserves
            <br />
            an open book.
          </h2>
          <p>
            <span dangerouslySetInnerHTML={{ __html: prose['transparency'] }} />
          </p>
          <div className="report-status">
            <span className="live-dot"></span> Financial reports: not published yet
          </div>
        </div>
        <div className="faq">
          {faqs.map((faq) => (
            <details open={faq.open} key={faq.question}>
              <summary>{faq.question}</summary>
              <div className="prose" dangerouslySetInnerHTML={{ __html: faq.answer }} />
            </details>
          ))}
        </div>
      </section>
      <section id="explore-project" className="section">
        <p className="eyebrow">GET TO KNOW PROJECT SURICATE</p>
        <h2>
          Meet the animals.
          <br />
          Follow the project.
        </h2>
        <p>
          <span dangerouslySetInnerHTML={{ __html: prose['explore'] }} />
        </p>
        <p>
          <a className="text-link" href="/animals.html">
            Meet all 20 animals →
          </a>{' '}
          ·{' '}
          <a className="text-link" href="/updates.html">
            Project updates →
          </a>
        </p>
      </section>
      <section className="closing">
        <span className="eyebrow">GOOD THINGS ARE GROWING.</span>
        <h2>
          The future looks
          <br />
          better <em>wild.</em>
        </h2>
        <a href="/collection.html" className="button dark">
          Clothing — coming soon ↗
        </a>
      </section>
    </main>
  );
}
