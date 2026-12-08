import type { PageContent } from '../types/content.ts';
import { SocialLinks } from '../components/SocialLinks.tsx';

function formatRoles(roles: string[]) {
  if (roles.length < 3) return roles.join(' and ');
  return roles.slice(0, -1).join(', ') + ', and ' + roles.at(-1);
}

export function Team({ profiles }: Pick<PageContent, 'profiles'>) {
  return (
    <main className="staff-page">
      <p className="eyebrow">PROJECT SURICATE</p>
      <h1>The Wonderful Team</h1>

      <div className="staff-grid">
        {profiles.map((person) => (
          <article className="staff-card" aria-labelledby={person.id + '-name'} key={person.id}>
            <img
              className="staff-photo"
              src={person.photo}
              alt={'Portrait of ' + person.name}
              width="600"
              height="600"
              loading="lazy"
            />
            <h2 className="staff-name" id={person.id + '-name'}>
              {person.name}
            </h2>
            <h3 className="staff-roles">{formatRoles(person.roles)}</h3>
            {person.socials.length > 0 && (
              <div className="staff-socials">
                <SocialLinks links={person.socials} />
              </div>
            )}
          </article>
        ))}
      </div>
    </main>
  );
}
