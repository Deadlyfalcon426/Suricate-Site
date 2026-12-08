# Cloudflare Pages backend

This folder contains server-side Pages Functions for Discord OAuth2 login/callback, session inspection, logout, and access checks for `/staff/*` resources. Shared cookie, HMAC, session, and roster-authorization helpers live in `src/server/auth.js`.

Maintain React UI in `src/components/` and `src/pages/`, browser logic in `src/client/`, supplied assets/CSS in `src/static/`, structured content in `data/`, and longer Markdown in `content/`. `public/` is generated and ignored by Git. Build from committed content using `npm ci` and `node scripts/build.mjs`. Never read maintained content from existing output. `functions/` stays at the repository root outside published assets.

See [Authentication and staff access](../README.md#authentication-and-staff-access) in the root README for the route table, OAuth2 flow, session format, middleware behavior, runtime bindings, security requirements, and known limitations. See [JavaScript, JSDoc, and TypeScript](../README.md#javascript-jsdoc-and-typescript) for runtime-specific checking and development conventions. Keep those details there rather than duplicating them here.

The minimal staff dashboard supports authentication integration testing. The content-editing backend remains unfinished. The proposed editing flow is validated edits to readable content files keyed by stable staff IDs, followed by GitHub commits that trigger the normal static build. No editing APIs, GitHub write integration, CMS, database, or role-specific permission system are implemented. Public builds consume committed content only and need no runtime credentials or remote data requests.

New request handlers belong here; for example, `functions/api/auth/session.js` handles `GET /api/auth/session`. Keep shared server logic in `src/server/` and secrets in Cloudflare runtime bindings or ignored local secret files, never browser files or committed content. Static preview servers do not execute Functions or enforce middleware.

Documentation: https://developers.cloudflare.com/pages/functions/get-started/
