# Future Cloudflare Pages backend

This folder is reserved for server-side Cloudflare Pages Functions, such as authentication and API endpoints. No backend is implemented yet.

Keep browser-facing files in `public/`. Add server-side JavaScript or TypeScript handlers here when implementing the backend; Pages maps their file paths to routes (for example, `functions/api/session.js` handles `/api/session`). The `functions/` directory stays at the repository root, alongside `public/`.

Configure future secrets using Cloudflare's secret and binding settings, rather than putting them in browser files or committing them to the repository.

Documentation: https://developers.cloudflare.com/pages/functions/get-started/
