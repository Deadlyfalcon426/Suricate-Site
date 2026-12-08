import type { PageContent } from '../types/content.ts';

export function Updates({ updates }: Pick<PageContent, 'updates'>) {
  return (
    <main>
      <p className="eyebrow">ON THE LOOKOUT</p>
      <h1>Project Updates</h1>
      {updates.length ? (
        updates.map((update) => (
          <article id={update.id} key={update.id}>
            <h2>{update.title}</h2>
            <time dateTime={update.date}>{update.date}</time>
            <div className="prose" dangerouslySetInnerHTML={{ __html: update.body }} />
          </article>
        ))
      ) : (
        <section className="empty" aria-labelledby="empty-title">
          <h2 id="empty-title">No updates yet.</h2>
          <p>Future project updates will appear here.</p>
        </section>
      )}
    </main>
  );
}
