import { ErrorPage } from "../pages/ErrorPage.tsx";
import { Announcement } from './Announcement.tsx';
import { Header } from './Header.tsx';
import { Footer } from './Footer.tsx';
import socials from "../../data/socials.json";
import { SessionProvider } from "../client/SessionProvider.tsx";

export interface ErrorDocumentProps {
    status: number;
    message: string;
    browserScript: string;
}

export function ErrorDocument(props: ErrorDocumentProps) {
    const {status, message, browserScript} = props;
    return (
        <html lang="en">
            <head>
                <meta charSet="utf-8" />
                <meta name="viewport" content="width=device-width, initial-scale=1" />
                <title>Error {status} | Project Suricate</title>
                <link rel="stylesheet" href="/pages.css" />
                <link rel="stylesheet" href="/theme.css" />
                <link rel="stylesheet" href="/header.css" />
                <link rel="stylesheet" href="/socials.css" />
            </head>
            <body>
                <SessionProvider>
                    <Announcement />
                    <Header path="Error" />
                    <ErrorPage status={status} message={message} />
                    <Footer socials={socials} floating={false} />
                </SessionProvider>
                <script
                    id="error-data"
                    type="application/json"
                    dangerouslySetInnerHTML={{
                        __html: JSON.stringify(props).replaceAll('<', '\\u003c')
                    }}
                />
                <script type="module" src={browserScript} />
            </body>
        </html>
    );
}