# Project Suricate

A wildlife-inspired apparel project with React and TypeScript frontend components, complete static HTML, Vite browser bundles, and Cloudflare Pages Functions for staff authentication.

Production: **https://projectsuricate.studio/**

Real sales are not open. Clothing is coming soon; the separate checkout links to a $1 USD Stripe sandbox item. No merchandise is shipped and no production payment or order backend is connected.

## Pages and features

All eight public pages contain their full content without JavaScript. React hydrates the same document to add menus, theme controls, and session UI. Navigation uses ordinary anchors, with explicit local `.html` destinations and extensionless production canonical URLs. There is no client router, state library, CSS framework, or CMS backend.

| Public output | React source | Content |
| --- | --- | --- |
| `index.html` | `src/pages/Home.tsx` | Mission, conservation pledge, planned recipients, transparency and FAQs |
| `animals.html` | `src/pages/Animals.tsx` | 20 animal cards from `data/animals.json`; no current conservation-status assessment |
| `collection.html` | `src/pages/Collection.tsx` | Coming-soon notice |
| `checkout.html` | `src/pages/Checkout.tsx` | Stripe sandbox checkout and testing instructions |
| `team.html` | `src/pages/Team.tsx` | Public profiles from `data/staff.json` and `data/staff-order.json` |
| `updates.html` | `src/pages/Updates.tsx` | `content/updates.json` and referenced Markdown; initially “No updates yet.” |
| `404.html` | `src/pages/NotFound.tsx` | Missing-page notice and home link |
| `500.html` | `src/pages/ServerError.tsx` | Server-error notice and home link |

`src/pages/StaffDashboard.tsx` composes the private dashboard. Its shell is rendered into `.suricate-generated/dashboard.js`, imported by the existing Function. Neither dashboard HTML nor this module enters `public/` or the sitemap. Its UI code may be in public browser bundles; it contains no private data. Identity comes only from the authorized session API.

## Required layout for every page

Every page, including checkout, errors, and the dashboard, uses `src/components/Announcement.tsx`, `Header.tsx`, and `Footer.tsx`, composed by `Document.tsx`. Edit shared layout once in these components and rebuild. `public/` is generated and ignored; never edit it or recover maintained content from it. Legacy template includes, placeholders, and string replacement machinery have been removed.

Keep page notices inside `<main>`. Discord, Instagram, and TikTok remain inside the footer in normal document flow. Only the homepage has a floating social bar; `Footer.tsx` renders both bars from the same validated organization accounts and retains footer intersection, alignment, and focus-transfer behavior. Navigation `aria-current` is derived from the page path by `Header.tsx`.

Shared CSS stays in `src/static/` with its existing URLs. React renders directly under `body`, preserving selectors such as `body > header`. Markdown block wrappers use `.prose { display: contents }` to retain existing layout. Check visual appearance and mobile behavior separately from structural validation.

## Local preview

Use Node 24 from `.node-version`, then:

```sh
npm ci
npm run dev:pages
```

On Windows with restricted PowerShell script execution, use `npm.cmd`. The preferred workflow is the HTTPS Wrangler Pages URL printed in the terminal (usually **https://localhost:8788/**). Accept its local development certificate as needed. Configure auth bindings in an ignored `.dev.vars` file for real Discord login; see [Authentication and staff access](#authentication-and-staff-access).

`scripts/dev-pages.mjs` performs the initial build, starts HTTPS Pages, and watches `src/`, `data/`, `content/`, and `scripts/`. Edits trigger serialized rebuilds; **refresh the browser manually** after “Rebuilt.” It does not use Vite's development server or hot module replacement. Failed builds retain the previous output. Wrangler handles Functions development. Restart after changing dependencies, compiler configuration, or environment bindings. Additional arguments go to Wrangler, for example `npm run dev:pages -- --port 8789`.

For public-only previews, build first and use VS Code Live Server with the existing `/public` workspace root, or `python -m http.server 3000 --directory public`. Open the server root, not `/public`. These static servers cannot test authentication, private routes, or Cloudflare redirects. Use explicit `.html` links locally, including `/team.html`.

## Files and structure

| Path | Purpose |
| --- | --- |
| `src/components/` | Shared layout and reusable React UI, including social links |
| `src/pages/` | Ordinary page components; `Page.tsx` selects the page without a router |
| `src/client/` | Hydration entry, shared session provider, theme hook |
| `src/types/content.ts` | Browser-safe content and component boundaries |
| `src/static/` | CSS, supplied assets, dormant clothing JavaScript and Cloudflare routing files |
| `data/pages.json` | Page paths, metadata, canonical/sitemap flags, maintained modification dates |
| `data/site.json` | Production origin, shared metadata, homepage structured data |
| `data/animals.json`, `data/faqs.json` | Ordered records and Markdown FAQ answers |
| `data/staff.json`, `data/staff-order.json` | Server roster plus separate display order; loader exports an explicit public field allowlist |
| `data/socials.json` | Ordered organization social accounts |
| `content/home/`, `content/checkout/` | Longer Markdown prose |
| `content/updates.json`, `content/updates/*.md` | Ordered update metadata and Markdown bodies |
| `scripts/build.mjs` | Single build entry: validation, Vite, React rendering, staging, sitemap, publication |
| `scripts/render-react.tsx` | Build-only React document/main renderer, never shipped to browsers |
| `scripts/load-staff.mjs`, `validate-socials.mjs`, `render-content.mjs` | Source/asset validation, safe profile extraction, Markdown parsing |
| `scripts/render-sitemap.mjs`, `validate-site.mjs` | Image sitemap and staged output validation |
| `scripts/*.test.mjs`, `integration/` | Source/build tests and actual HTTPS Pages/browser tests |
| `functions/`, `src/server/` | Existing handwritten authentication backend; unchanged by frontend migration |
| `.suricate-generated/` | Ignored server-only generated artifacts |
| `public/` | Ignored disposable deployment output |

Keep ordinary UI labels and page composition directly in JSX. Structured records and designated CMS content belong in `data/`; longer prose stays in `content/`. The former `data/pages/*.json` label dictionaries were moved into their page components without changing wording. Public content edits update the affected maintained date in `data/pages.json`; content-preserving refactors retain dates.

To add an update, append an object such as `{ "id": "project-news", "title": "Project news", "date": "2026-11-20", "bodyFile": "updates/project-news.md" }` to `content/updates.json` and add its Markdown body. Updates stay on the existing updates page. Markdown uses CommonMark with raw HTML disabled. Links must use HTTPS, explicit local `.html` paths, or anchors; images belong in static assets and JSX.

The dormant `src/static/script.js` and `store-header.js` remain for separately scoped clothing work; current pages load neither. Their collection/favorites CSS and concept garments are retained. Active header, session and floating social behavior now lives in React/TypeScript, and the superseded scripts have been removed.

## Maintaining staff profiles

For every staff-related task, follow this procedure. Profile content comes from `data/staff.json`, a top-level object keyed by stable staff ID. Display order comes only from `data/staff-order.json`, an array of those IDs; object key order has no effect on the page. Supplied photos belong in `src/static/assets/staff/`. Profiles are generated as complete HTML, visible without JavaScript or browser data requests.

1. Locate the person by their key in `data/staff.json`, for example `staff['kyle-y']`. Each value requires `name`, `roles`, `photo`, and `socials`; the object key is the ID, so do not add a redundant `id` field. Preserve other supplied data, including `UID` used by the server-side lookup. Use one record per person, even when they hold multiple roles. New IDs are based on names, such as `ahsan-mohammed`, and must be globally unique lowercase IDs using letters, numbers, and hyphens, starting with a letter. Keep the ID stable if a person's display name later changes.
2. Supply a nonempty ordered `roles` array of nonempty strings. Titles are rendered directly from JSON as a smaller `<h3>` immediately under the person's `<h2>` name. One role appears alone, two are joined with `and`, and three or more use commas and a final `, and`. Preserve the supplied role strings in `data/staff.json`, including lead and specialist titles; do not infer or invent roles. There are no role sections or empty-role headings.
3. Preserve roster size, roles, and ordering unless requested. To add a supplied person, add a new keyed record without replacing another profile or adding filler entries, and insert their ID into `data/staff-order.json`, keeping co-founders first and Ahsan Mohammed last. Each staff ID must appear exactly once in that array: missing, duplicate, and unknown IDs fail the build. Reorder cards by moving IDs in this array; it is never randomized at build time. To remove a person, remove their keyed record and their order entry; remove photos only if requested and unused.
4. Use only supplied names, links, and photos. `socials` is an ordered array of zero or more `{ "platform": "instagram", "url": "https://www.instagram.com/supplied-account/", "title": "Supplied member name on Instagram" }` objects. Every entry requires a supported platform, absolute HTTPS URL, and nonempty accessible title. The shared renderer escapes titles as icon image `alt` text, providing each link's accessible name. Staff links open in the same tab. Repeated platforms are supported and array order is preserved; legacy URL strings and unknown platforms fail validation. Use `socials: []` when no links are supplied; no filler icons or social container are rendered.
5. Use one supplied photo per person, preferably an optimized square 600 by 600 WebP. Store it in `src/static/assets/staff/`, name it after the stable person ID, such as `ahsan-mohammed.webp`, and set `photo` to the browser URL `/assets/staff/ahsan-mohammed.webp` (without `src/static/` or `public/`). JPG, JPEG, PNG, WebP, and AVIF are supported, with letters, numbers, underscores, and hyphens in filenames. Never invent or download portraits. When no photo is supplied, set `photo` to `/assets/staff/no_pfp_available.jpg`, the shared default profile image; do not use `null`. Supplied images have descriptive alt text, explicit dimensions, square cropping, and lazy loading. Preserve existing supplied filenames during unrelated edits; use the stable ID for new photo filenames.
6. Run `node scripts/build.mjs` before previewing or handing off a staff change. Never manually edit generated `public/team.html`. Maintain the heading and structure in `src/pages/Team.tsx`, styles in `src/static/staff.css`, and metadata in `data/pages.json`. Shared layout comes from `src/components/`. Commit maintained sources and requested assets, never generated HTML.
7. When public staff content changes, set the team entry's `updated` date in `data/pages.json` to the content modification date, then rebuild the sitemap. Internal refactors that preserve public content do not require a date change.
8. Review the diff and preview desktop, tablet, and mobile grids, subtitle wrapping, keyboard focus, the shared mobile menu, and profiles with JavaScript disabled. Preserve the shared announcement, navigation, footer, footer socials, and Team navigation link. The build validates layout structure; visual checks remain separate.

Example `data/staff.json` structure (replace the example with supplied details and actual roles; add the ID to `data/staff-order.json` as well):

```json
{
  "person-name": {
    "name": "Supplied person name",
    "roles": ["Artist"],
    "photo": "/assets/staff/no_pfp_available.jpg",
    "socials": []
  }
}
```

Example matching `data/staff-order.json`:

```json
["person-name"]
```

The build validates the complete roster, source files, and staged site before replacing generated output. Correct source data and rerun the build on failure:

- **Malformed JSON or missing fields:** supply a top-level object keyed by staff ID and the required member fields, plus the ID array in `data/staff-order.json`. Roles must be a nonempty array of nonempty strings. Use double quotes, no comments, and no trailing commas.
- **Invalid IDs or order:** use unique, stable object keys and list each exactly once in `data/staff-order.json`. Remove duplicate or unknown order entries and add missing IDs. Assign a new ID only to a new person or to correct an accidental copy.
- **Invalid social entries:** supply exactly `platform`, `url`, and `title` using supported platforms, supplied HTTPS URLs, and nonempty titles. Use an empty array for no links.
- **Missing or invalid photos:** correct the path or restore the supplied asset. Files must exist within `src/static/assets/staff/`; symlinked source trees are rejected. When no photo is supplied, use `/assets/staff/no_pfp_available.jpg`.
- **Template/layout errors:** correct the maintained components or validation and preserve the shared React component structure; do not hand-edit output.

Run component/build regression checks after changing components or validation:

```sh
npm test
```

The optional `UID` field connects a profile to Discord authentication; see [Authentication and staff access](#authentication-and-staff-access). A public profile without a matching string UID cannot sign in. Changing UIDs changes access as well as profile data, so verify supplied Discord IDs before editing them.

## Maintaining shared social links

Staff, footer, and floating links use `src/components/SocialLinks.tsx`. Edit organization accounts once in `data/socials.json`. Each entry has exactly `platform`, `url`, and a nonempty accessible `title`; arrays retain order and repeated platforms. Titles supply icon alt text. Organization links open in a new tab with `noopener noreferrer`; staff links stay in the same tab. Platforms are never inferred from hostnames, and no browser fetches roster or social JSON.

Supported platforms are `discord`, `github`, `instagram`, `linkedin`, `tiktok`, `tumblr`, and `youtube`. Add platforms to the single supported list in `scripts/validate-socials.mjs`, supply an SVG under `src/static/assets/social-logos/`, and update tests and this list. Validation rejects legacy URL strings, unsupported platforms, non-HTTPS links, malformed entries, and missing icons. The footer has no replacement placeholder; use React composition.

## JavaScript, JSDoc, and TypeScript

Frontend components use `.tsx`; maintained browser logic uses `.ts`. Prefer inference internally, explicit types at content/API/component boundaries, and ordinary function components with local state. The dashboard can be extended by importing and composing another component in `StaffDashboard.tsx`; ordinary component changes require no build-script edits. Add a new page deliberately in `Page.tsx`, the build's path registry, and `data/pages.json`.

| Configuration | Environment |
| --- | --- |
| `src/tsconfig.json` | Strict React/browser checking plus build-only JSX renderers |
| `tsconfig.json` | Node tooling/tests, using JSDoc for existing JavaScript |
| `src/static/tsconfig.json` | Retained dormant clothing scripts with DOM types |
| `functions/tsconfig.json`, `src/server/tsconfig.json` | Existing Cloudflare backend and editor types |

All retain strict checking, no implicit returns, unused-variable checks, and explicit relative import extensions. Frontend configuration uses DOM types and React JSX with bundler resolution; backend code retains its separate Workers environment. Type-only imports disappear from bundles. Vite compiles TypeScript; static assets are still copied unchanged, so do not put browser `.ts` files in `src/static/`.

`npm run typecheck:frontend` checks the migrated frontend. `npm run typecheck` checks every environment even if an earlier one fails. Frontend and Functions pass; existing diagnostics in old Node test fixtures and dormant clothing scripts remain. Strict options have not been weakened or errors suppressed. Node 24 runs erasable TypeScript syntax but cannot directly execute JSX; Vite compiles the renderer before Node imports it. TypeScript interfaces do not validate runtime API input or provision runtime bindings.

VS Code uses the workspace TypeScript version. No backend files were renamed or converted, and no Cloudflare compatibility settings or account-side bindings were changed.

## Authentication and staff access

The public site is generated from committed content. Staff authentication runs separately in Cloudflare Pages Functions at the repository root; `src/server/auth.js` is shared server code and imports the committed `data/staff.json` roster. Neither directory is copied into static assets. There is no database, session store, client-side authentication library, or content-editing backend.

### Routes and Discord OAuth2 flow

| Method and path | Implementation and behavior |
| --- | --- |
| `GET /api/auth/login` | `functions/api/auth/login.js`: starts Discord OAuth2 with a temporary state cookie and a `302` redirect |
| `GET /api/auth/callback` | `functions/api/auth/callback.js`: validates state, exchanges the code, checks the Discord UID, sets a session, and redirects with `302` to `/staff/dashboard` |
| `GET /api/auth/session` | `functions/api/auth/session.js`: returns `{ authenticated: true, staffId, name, roles }` JSON for a valid, authorized session |
| `POST /api/auth/logout` | `functions/api/auth/logout.ts`: checks Origin, expires the session cookie, and redirects with `303` to `/` |
| `GET /staff/dashboard` | `functions/staff/dashboard/index.ts`: minimal private integration dashboard; protected by parent middleware |
| `/staff/*` | `functions/staff/_middleware.ts`: checks the session for every request method before calling `context.next()` |
| `/team.html` (canonical `/team`) | Public Team page; no authentication required |
| `/staff`, `/staff.html` | Exact legacy public-page paths permanently redirected to `/team`; these are not portal entry points |

1. Login requires `DISCORD_CLIENT_ID` and `DISCORD_REDIRECT_URL`. It generates 32 cryptographically random bytes as a 64-character hexadecimal state value and stores `oauth_state` with `HttpOnly; Secure; SameSite=Lax; Max-Age=600; Path=/api/auth`. The Discord authorization URL requests `response_type=code` and only the `identify` scope.
2. Callback requires all four bindings listed below. It requires a nonempty code and matching, nonempty query/cookie state values. The shared cookie reader rejects duplicate cookies with the requested name. This flow uses state and a client secret; PKCE is not implemented.
3. The server posts form-encoded credentials, code, redirect URI, and `grant_type=authorization_code` to `https://discord.com/api/oauth2/token`, then calls `https://discord.com/api/v10/users/@me` with the returned bearer token. Non-OK responses, fetch errors, and JSON parse errors return authentication failures. Tokens are used during this callback only; they are not stored in cookies or persisted, and there is no token refresh flow.
4. `verifyUIDAndReturnID` matches the Discord user ID by strict equality against a member's `UID` string in `data/staff.json` and returns that member's stable object key. An unknown UID receives `403`. Display names, role text, and Discord guild membership do not authorize access. The code does not check guild membership or implement role-specific permissions; every matched staff member has the same portal access.
5. Success issues the session cookie, expires the temporary state cookie, and redirects to `/staff/dashboard`. Callback failures return plain text and do not clear the state cookie; it remains until its ten-minute browser expiry or a subsequent login replaces it.

Auth handlers use `Cache-Control: no-store`, including explicit error responses except the login handler's missing-configuration error. Missing required configuration returns `500`; invalid callback input and Discord exchange/user lookup failures normally return `400`. Session inspection returns plain-text `401` for missing, malformed, tampered, or expired sessions and `403` for a signed session whose UID is no longer authorized, rather than an `{ authenticated: false }` JSON contract for those failures.

### Sessions and middleware

`__Host-suricate_session` contains `base64url(JSON payload).base64url(HMAC signature)`. The payload is `{ staffUID, expiresAt }`, with `expiresAt` in epoch milliseconds, one hour after issuance. Web Crypto HMAC-SHA-256 signs the encoded payload using `SESSION_SECRET`; verification uses `crypto.subtle.verify`. The payload is signed, not encrypted, and the token is a custom format rather than a JWT. The cookie uses `HttpOnly; Secure; SameSite=Lax; Max-Age=3600; Path=/` with no Domain attribute.

`verifySession` rejects missing/duplicate cookies, malformed token components, invalid base64url/signatures, invalid payload fields, and expired timestamps. It verifies the signature before parsing JSON and rechecks UID membership against the bundled roster on every request. Roster changes take effect after redeployment, not through a live data lookup. There is no sliding expiry or renewal endpoint; sign in again after expiry.

The middleware returns `401` or `403` directly; despite its inline redirect comment, it does not send anonymous users to login. Missing server configuration returns `500`. Authorized requests proceed with `context.next()`, and the returned response is copied with `Cache-Control: private, no-store`. The middleware does not attach a staff ID or roles to `context.data`. It covers `/staff/*`, not `/api/*`; any future private API must perform its own server-side session and permission checks.

Function invocation is controlled separately by `src/static/_routes.json`: `include: ["/*"]` with exact exclusions for `/staff`, `/staff.html`, `/team`, and `/team.html`. Do not broaden those to `/staff/*`, which would bypass protection of portal resources. The public Team page and legacy redirects remain accessible without a session.

Logout requires a present `Origin` equal to the request URL's origin. Same-origin POSTs work on production, preview, and local hosts; missing, opaque (`null`), and mismatched origins receive `403`. GET does not perform logout. It does not require an existing session or contact Discord. Expiring the browser cookie does not invalidate a copied token: it remains usable until expiry unless the UID is removed from the deployed roster or `SESSION_SECRET` changes. There is no per-session revocation store; secret rotation invalidates all existing sessions.

### Environment and runtime setup

Set these Cloudflare Pages runtime bindings for each deployment environment that needs auth. The static build does not read them and succeeds without them.

| Binding | Required by | Value |
| --- | --- | --- |
| `DISCORD_CLIENT_ID` | Login, callback | Discord application client ID |
| `DISCORD_REDIRECT_URL` | Login, callback | Absolute callback URL for that environment, such as `https://projectsuricate.studio/api/auth/callback`; register the identical URI in Discord |
| `DISCORD_CLIENT_SECRET` | Callback | Discord application's client secret; store as a secret |
| `SESSION_SECRET` | Callback, session inspection, staff middleware | Strong randomly generated signing secret; store as a secret and keep consistent across session issuers/verifiers |

Keep credentials in Cloudflare settings or ignored local `.dev.vars` files, never in committed data, templates, browser JS, or URLs. `.env*` and `.dev.vars*` are ignored except example/template filenames; no environment template, environment loader, or Wrangler deployment configuration is supplied. Wrangler and Playwright are development dependencies; `npm run dev:pages` builds the site, starts a local HTTPS Pages runner, and watches frontend/content sources for rebuilds; refresh the browser manually. `data/site.json` configures public build URLs only; it does not supply runtime OAuth bindings or the logout origin check.

To exercise the backend locally, run `npm run dev:pages` from the repository root, with local bindings in an ignored `.dev.vars` file. Register a matching callback URI in Discord and verify cookie behavior with the runner/browser: the auth cookies always require Secure and are not relaxed for development. Static Live Server/Python previews cannot verify this flow. Check auth cookies, callbacks, middleware, public Team access, legacy redirects, and cache headers on an appropriately configured Cloudflare preview; account settings are not validated by the build.

### Dashboard, menu, and integration testing

The shared three-dot menu contains the existing theme toggle and session-dependent Login or Dashboard/Logout actions. Header and dashboard share one `/api/auth/session` request with same-origin credentials and caching disabled. The HttpOnly cookie is never read by browser JavaScript. Staff details appear only after a validated successful response and are inserted as text. Session errors clear identity and offer retry; `401`/`403` shows Login. Returning to a tab or restoring a page rechecks the session. Logout uses native POST forms and the endpoint's `303` redirect. The dashboard displays "Hi, [staffId]", name, ordered roles, and "Under development"; it requires JavaScript for identity display, but its logout form works without it.

The dashboard's shared layout is built into an ignored server-only module, imported by the Function under `functions/staff/dashboard/`. Always run the build before Functions bundling or typechecking, including on a fresh checkout. The parent middleware blocks anonymous requests with `401` and unauthorized UIDs with `403`; there is no automatic login redirect. Successful dashboard HTML is `private, no-store` and noindex. Static Live Server previews support public layout/theme checks but cannot provide session status, login, or a private dashboard.

Run:

```sh
node scripts/build.mjs
npm test
npm run typecheck
npx playwright install chromium
npm run test:integration
```

The integration command starts an isolated HTTPS Wrangler Pages process with an ephemeral signing secret. Tests sign sessions locally using the current roster; they do not need Discord credentials or add an authentication bypass. Do not point these tests at production. They cover denial of missing/invalid/expired/unauthorized sessions, cache and cookie headers, POST logout, public Team and legacy redirects, desktop/mobile menu behavior, theme persistence, focus, failed session requests, and restored-page refresh. Browser API mocks test rendering failures; separate requests exercise actual Functions authorization.

For a live OAuth smoke test, configure all four runtime bindings and register that environment's exact callback URI in Discord. On its HTTPS origin, open the menu, choose Login, authenticate with an authorized Discord account, confirm dashboard identity and secure cookie flags, then Logout and verify another dashboard request is denied. Test a non-roster account receives `403`. Verify production/preview binding values and Discord behavior separately; automated tests do not validate external account settings.

### Security requirements and known limitations

Keep authentication and authorization on the server and reuse the shared verifier. Preserve OAuth state validation, HMAC verification before payload use, expiry checks, roster checks, cookie flags, and non-cacheable private responses. Treat `UID` as a supplied Discord identifier string, not a JavaScript number; keep mappings unique and review them as access-control changes. The staff loader validates profile content and ordering but does not validate UID format or uniqueness; lookup returns the first matching UID in object iteration order. UID values are bundled with server code and are not rendered into public profile cards or copied as a public JSON file.

Current limitations and review concerns:

- The dashboard is for identity and integration testing only. No editing APIs, GitHub write integration, or permission matrix is implemented. The editing proposal in [the Functions README](functions/README.md) remains future work.
- Discord response fields are read as `result.access_token ?? null` and `result.id ?? null` without explicit nonempty-string schema validation. UID lookup subsequently rejects non-string or empty IDs, but token response validation is incomplete.
- Session logout is browser-local only, and callback error paths retain temporary state as described above.
- `npm test` includes direct auth/session/middleware tests with mocked Discord responses. `npm run test:integration` exercises actual Pages routing, middleware, session inspection, logout, and browser UI with locally signed sessions. Live Discord OAuth still needs the manual smoke test above. Type checking is not a security or integration test; strict frontend and Functions checks pass; pre-existing diagnostics remain in older Node tests and dormant clothing scripts.
- Review of the current roster found 10 UID mappings, all nonempty strings with no duplicates; the regression suite checks this invariant. Login's missing-configuration response lacks `Cache-Control: no-store`, unlike its successful response; this pre-existing behavior is reported without changing the endpoint.

## Build and hosting

`node scripts/build.mjs` remains the single build entry point:

1. Validate maintained source paths, manifest, records, dates, Markdown, staff ordering/photos, and social links.
2. Compile `src/client/hydrate.tsx` with Vite into hashed browser assets and compile a separate Node-only React renderer into an isolated staging directory. Vite's internal manifest is consumed and removed before publication.
3. Render eight complete public documents and the anonymous dashboard shell from the same React components used for hydration. Serialize only page-relevant validated public content; explicitly strip UID and unlisted roster fields. Dashboard identity is never serialized.
4. Copy maintained assets, generate sitemap/robots, and validate the staged documents, layout, IDs, navigation, links, and files. Replace `public/` only after validation and write the dashboard string module separately. Remove stale output; restore prior output on publication failure where possible.

Source trees/output symlinks are rejected. Source and output paths remain confined to the workspace. Builds do not read maintained content from `public/` or fetch remote content. Ordering and UTF-8 output remain deterministic. A failed restore retains its staging backup for recovery. Browser bundles contain no server imports, credentials, raw roster, or Discord UIDs. React adds browser weight and compilation steps in exchange for ordinary, readable components; serialized public content is also present in static HTML to support hydration.

The image sitemap inspects rendered public `main` content, includes local JPG/JPEG, PNG, WebP, AVIF and GIF images, and deduplicates per page. Shared chrome, social icons, placeholder portraits, and the private dashboard are excluded. Homepage art and supplied public portraits remain included. Checkout and both error pages remain noindex and outside the sitemap. Maintained dates do not change on rebuild.

```sh
npm ci
node scripts/build.mjs
npm test
npm run typecheck
npm run test:integration
```

Install Playwright Chromium with `npx playwright install chromium` when needed. Browser tests cover all public pages without JavaScript, hydration errors and one session fetch per load, plus the real Pages checks described above. Run desktop/tablet/mobile and theme comparisons after layout changes. Live Discord OAuth requires a separately configured HTTPS Cloudflare preview; local signed-session tests cannot verify Discord account settings or bindings.

| Existing Cloudflare Pages setting | Value |
| --- | --- |
| Framework preset | None |
| Build command | `node scripts/build.mjs` |
| Output directory | `public` |
| Project root | Repository root |

Keep dependency installation enabled and the committed lockfile. Node 24 is pinned in `.node-version`; confirm installation and Node version in the next preview build log. Pages deploys root `functions/` separately. No production deployment or hosting settings were changed. Change the production origin once in `data/site.json` to regenerate public metadata, schema, sitemap and robots URLs; OAuth/logout runtime origins still come from runtime bindings.

## Content and launch status

The conservation pledge is **50% of net profit**, not half of revenue or the purchase price. The planned donation goal is **$10,000**: $3,000 for Rainforest Trust, $3,000 for Center for Biological Diversity, $2,000 for Wild Ones, and $2,000 for Conserve Wildlife Foundation of New Jersey. These are planned recipients, not claimed partners or endorsements. No verified sales or donation totals are presented, and financial reports and receipts are not yet published.

## Before selling
Replace concept artwork with approved product photography and original print designs. Add verified product specifications, prices, inventory, fulfillment, contact information, privacy/return/shipping policies, and a real checkout integration. Test the complete purchase flow before enabling sales. Publish financial reports and donation receipts when ready. Confirm all public commitments and intended recipient names before launch.

## Document interpretation
Source: Project-Suricate.pdf and Project_Suricate_Logo.jpg supplied by the user.
The document commits 50% of net profit to conservation and gives planned recipient goals of $3,000, $3,000, $2,000, and $2,000. It inconsistently calls financial reporting weekly and every two weeks, so this site labels the schedule as being finalized. No actual donations, sales, memberships, charitable status, or endorsements are asserted. Internal team rosters and sales quotas are intentionally omitted from the public site. The six garments in the retained collection code are illustrative concepts created for this website from species listed in the plan, not final supplied products or currently displayed merchandise.
