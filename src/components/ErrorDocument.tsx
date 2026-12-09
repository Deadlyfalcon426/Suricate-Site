import { ErrorPage } from "../pages/ErrorPage.tsx";

interface ErrorDocumentProps {
    status: number;
    message: string;
}

export function ErrorDocument({ status, message }: ErrorDocumentProps) {
    return (
        <html lang="en">
            <head>
                <meta charSet="utf-8" />
                <title>Error {status} | Project Suricate</title>
                <link rel="stylesheet" href="/pages.css" />
                <link rel="stylesheet" href="/theme.css" />
            </head>
            <body>
                <ErrorPage status={status} message={message} />
            </body>
        </html>
    );
}