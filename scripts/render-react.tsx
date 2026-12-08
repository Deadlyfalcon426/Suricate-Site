import { renderToString } from 'react-dom/server';
import { Document } from '../src/components/Document.tsx';
import { Page } from '../src/pages/Page.tsx';
import { SessionProvider } from '../src/client/SessionProvider.tsx';
import type { PageProps } from '../src/types/content.ts';

export function renderPage(props: PageProps) {
  return '<!doctype html>\n' + renderToString(<Document {...props} />);
}

export function renderMain(props: PageProps) {
  return renderToString(
    <SessionProvider>
      <Page pageKey={props.page.key} content={props.content} />
    </SessionProvider>
  );
}
