import { hydrateRoot } from 'react-dom/client';
import { Document } from '../components/Document.tsx';
import type { PageProps } from '../types/content.ts';

const data = document.getElementById('page-data');
if (!data?.textContent) throw new Error('Missing build-generated page data');
// Only our build writes this payload. External API responses are validated by SessionProvider.
const props: PageProps = JSON.parse(data.textContent);
hydrateRoot(document, <Document {...props} />);
