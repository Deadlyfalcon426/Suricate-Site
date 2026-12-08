import { renderToStaticMarkup } from 'react-dom/server';
import { SocialLinks } from '../src/components/SocialLinks.tsx';
import { Team } from '../src/pages/Team.tsx';
import type { PageContent, PublicProfile, SocialLink } from '../src/types/content.ts';

export function socialMarkup(links: SocialLink[], newTab: boolean) {
  return renderToStaticMarkup(<SocialLinks links={links} newTab={newTab} />);
}

export function profileMarkup(profiles: PublicProfile[]) {
  const content: PageContent = { profiles, prose: {}, animals: [], faqs: [], updates: [] };
  return renderToStaticMarkup(<Team {...content} />);
}
