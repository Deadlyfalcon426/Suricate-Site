import { hydrateRoot } from 'react-dom/client';
import { Document } from '../components/Document.tsx';
import { ErrorDocument } from '../components/ErrorDocument.tsx';
import type { PageProps } from '../types/content.ts';
import type { ErrorDocumentProps } from '../components/ErrorDocument.tsx';

const data = document.getElementById('page-data');
const errorData = document.getElementById('error-data');

if(errorData?.textContent){
    const props: ErrorDocumentProps = JSON.parse(errorData.textContent);
    hydrateRoot(document, <ErrorDocument {...props} />);
} else{
    if (!data?.textContent) throw new Error('Missing build-generated page data');
    // Only our build writes this payload. External API responses are validated by SessionProvider.
    const props: PageProps = JSON.parse(data.textContent);
    hydrateRoot(document, <Document {...props} />);
}