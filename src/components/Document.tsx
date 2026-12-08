import { Announcement } from './Announcement.tsx';
import { Header } from './Header.tsx';
import { Footer } from './Footer.tsx';
import { Page } from '../pages/Page.tsx';
import { SessionProvider } from '../client/SessionProvider.tsx';
import type { PageProps } from '../types/content.ts';

// Escaping '<' prevents content from closing the JSON script element.
function serialize(value: unknown) {
  return JSON.stringify(value).replaceAll('<', '\\u003c');
}

export function Document(props: PageProps) {
  const { page, site, content, socials, browserScript } = props;
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
        {Object.entries(page.meta).map(([name, value]) => {
          let text = typeof value === 'string' ? value : page.title;
          if (['og:url', 'og:image', 'twitter:image'].includes(name)) text = site.origin + text;
          return name.startsWith('og:') ? (
            <meta key={name} property={name} content={text} />
          ) : (
            <meta
              key={name}
              name={name}
              content={text}
              suppressHydrationWarning={name === 'theme-color'}
            />
          );
        })}
        {page.verifications?.map((value, index) => (
          <meta key={index} name="google-site-verification" content={value} />
        ))}
        <title>{page.title}</title>
        {page.canonical && <link rel="canonical" href={site.origin + page.url} />}
        <link rel="icon" href={page.icon} />
        {page.styles.map((path) => (
          <link key={path} rel="stylesheet" href={path} />
        ))}
        <link rel="stylesheet" href="/theme.css?v=20261208" />
        {page.key === 'home' && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: serialize(site.structuredData).replaceAll('{origin}', site.origin)
            }}
          />
        )}
      </head>
      <body>
        <SessionProvider>
          <Announcement />
          <Header path={page.path} />
          <Page pageKey={page.key} content={content} />
          <Footer socials={socials} floating={page.key === 'home'} />
        </SessionProvider>
        <script
          id="page-data"
          type="application/json"
          dangerouslySetInnerHTML={{ __html: serialize(props) }}
        />
        <script type="module" src={browserScript} />
      </body>
    </html>
  );
}
