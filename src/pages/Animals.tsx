import type { PageContent } from '../types/content.ts';

export function Animals({ animals }: Pick<PageContent, 'animals'>) {
  return (
    <main>
      <p className="eyebrow">MEET THE WILDLIFE</p>
      <h1>
        Twenty animals.
        <br />A world worth protecting.
      </h1>
      <p className="intro">
        Meet Project Suricate's 20 muses, at-risk animals from across the world. These short
        introductions explore their habitats and distinctive traits. Not all animals presented have
        apparel designs— yet.
      </p>
      <p className="note">
        Some entries describe groups rather than a single species. Conservation status differs
        between species and populations; this page does not assign one status to every animal.
      </p>

      <section className="grid" aria-label="The 20 animals in the design plan">
        {animals.map((animal) => (
          <article className="card" id={animal.id} key={animal.id}>
            <span className="number">{animal.label}</span>
            <h2>{animal.name}</h2>
            <p>{animal.description}</p>
          </article>
        ))}
      </section>
      <p className="note">Various sources consulted.</p>
    </main>
  );
}
