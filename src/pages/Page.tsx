import { Home } from './Home.tsx';
import { Animals } from './Animals.tsx';
import { Collection } from './Collection.tsx';
import { Checkout } from './Checkout.tsx';
import { Team } from './Team.tsx';
import { Updates } from './Updates.tsx';
import { NotFound } from './NotFound.tsx';
import { ServerError } from './ServerError.tsx';
import { StaffDashboard } from './StaffDashboard.tsx';
import type { PageContent } from '../types/content.ts';

export function Page({ pageKey, content }: { pageKey: string; content: PageContent }) {
  switch (pageKey) {
    case 'home':
      return <Home {...content} />;
    case 'animals':
      return <Animals {...content} />;
    case 'collection':
      return <Collection />;
    case 'checkout':
      return <Checkout {...content} />;
    case 'team':
      return <Team {...content} />;
    case 'updates':
      return <Updates {...content} />;
    case 'not-found':
      return <NotFound />;
    case 'server-error':
      return <ServerError />;
    case 'staff-dashboard':
      return <StaffDashboard />;
    default:
      throw new Error('Unknown page: ' + pageKey);
  }
}
