export interface SocialLink {
  platform: string;
  url: string;
  title: string;
}

// This is deliberately separate from the server roster. UID never crosses this boundary.
export interface PublicProfile {
  id: string;
  name: string;
  roles: string[];
  photo: string;
  socials: SocialLink[];
}

export interface PageContent {
  prose: Record<string, string>;
  animals: { id: string; label: string; name: string; description: string }[];
  faqs: { question: string; answer: string; open: boolean }[];
  profiles: PublicProfile[];
  updates: { id: string; title: string; date: string; body: string }[];
}

export interface PageMetadata {
  key: string;
  path: string;
  url: string;
  title: string;
  canonical: boolean;
  meta: Record<string, string | { pageTitle: true }>;
  styles: string[];
  icon: string;
  verifications?: string[];
}

export interface PageProps {
  page: PageMetadata;
  site: { origin: string; structuredData: unknown };
  content: PageContent;
  socials: SocialLink[];
  browserScript: string;
}
