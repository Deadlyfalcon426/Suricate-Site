# Future Cloudflare Pages backend

This folder is reserved for server-side Pages Functions. No backend is implemented.

Maintain browser assets in `src/static/`, page templates in `src/templates/`, structured content in `data/`, and longer Markdown in `content/`. `public/` is generated and ignored by Git. Build from committed content using `npm ci` and `node scripts/build.mjs`. Never read maintained content from existing output. `functions/` stays at the repository root outside published assets.

The intended future editing flow is Discord authentication, server-side authorization, validated edits to readable content files keyed by stable staff IDs, then GitHub commits that trigger the normal static build. Public builds consume committed content only and need no credentials or remote data requests. This migration adds no authentication fields, permission mappings, clients, CMS, webhooks, databases or deployment automation.

Future handlers belong here (for example, `functions/api/session.js` maps to `/api/session`). Secrets belong in Cloudflare secret/binding settings, never browser files or committed content.

Documentation: https://developers.cloudflare.com/pages/functions/get-started/
