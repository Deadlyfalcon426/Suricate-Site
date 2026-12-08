import type { SocialLink } from '../types/content.ts';

export function SocialLinks({ links, newTab = false }: { links: SocialLink[]; newTab?: boolean }) {
  return (
    <>
      {links.map(({ platform, url, title }, index) => (
        <a
          key={index}
          className="social-link"
          data-platform={platform}
          href={url}
          target={newTab ? '_blank' : undefined}
          rel={newTab ? 'noopener noreferrer' : undefined}
        >
          <img
            src={'/assets/social-logos/' + platform + '.svg'}
            alt={title}
            width="28"
            height="28"
          />
        </a>
      ))}
    </>
  );
}
