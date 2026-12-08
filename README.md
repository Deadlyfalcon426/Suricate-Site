# Project Suricate

A responsive website for a wildlife-inspired apparel project, with generated HTML, CSS, and browser JavaScript plus Cloudflare Pages Functions for staff authentication.

Site address: **https://projectsuricate.studio/**

The website introduces the project, with a separate coming-soon clothing page. Real sales are not open and the clothing cart is unavailable. A hosted Stripe sandbox checkout is available for testing only; no production payment processing or order backend is connected.

## Pages and features

The `public/` paths below are generated preview/output files, not editing locations. Page renderers live in `src/templates/pages/`, short copy in `data/pages/`, and longer prose in `content/`; see the source mapping below.

- **Homepage (`public/index.html`)**: the project mission, conservation goals, transparency information, FAQs, and a link to the coming-soon clothing page.
- **Clothing (`public/collection.html`)**: a coming-soon notice for wildlife-inspired tees and hoodies. Product previews, collection filters, and favorites are not currently available.
- **Test checkout (`public/checkout.html`)**: a link to Stripe's hosted sandbox checkout for a $1 USD test item. No real money is collected or merchandise shipped; this does not restore the previous multi-item clothing cart.
- **Animals (`public/animals.html`)**: introductions to the 20 animals in the project plan. Some entries describe animal groups rather than individual species; the page does not provide a current conservation-status assessment.
- **Updates (`public/updates.html`)**: an empty updates page displaying “No updates yet.” Add updates through `content/updates.json` and referenced Markdown bodies.
- **Team (`public/team.html`)**: one card per person in a continuous grid, with names as headings and role subtitles generated from `data/staff.json`. Accessible from the shared Team navigation link on every page at `/team.html`. It uses normal public-page metadata and sitemap inclusion. Profiles are complete HTML and remain visible without JavaScript.
- **Not found page (`public/404.html`)**: a simple page with a homepage return link. It also serves as the custom missing-page template on Cloudflare Pages.

- **Server error page (`public/500.html`)**: a noindex error page with a try-again notice and homepage link, using the shared layout.

Every page must use the shared announcement banner, navigation header, footer banner, and footer social bar described below, including checkout and error pages. The shared sources live in `src/templates/layout/` and are assembled into every page by the build.

The previous collection implementation is retained in `src/static/script.js` and `src/static/store-header.js` for possible reuse when clothing previews return. No current HTML page loads either script. They contain six SVG garment concepts, collection filters, browser-local favorites, and earlier navigation and cart-unavailable behavior. Their matching collection and favorites styles remain in `src/static/style.css`, and `src/static/socials.css` retains a favorites-notification positioning rule. These remaining styles and documentation references do not mean the scripts execute on the current site.

The retained garment illustrations are concepts, not final artwork or product photography. Reusing the scripts requires restoring or adapting their expected page markup and reviewing their old navigation and checkout behavior. Current mobile navigation and theme switching use `src/static/header.js`; the homepage floating social bar uses `src/static/socials.js`. Fonts load from Google Fonts, with local font fallbacks.

## Required layout for every page

Every page, including checkout, 404, and 500, is assembled from the shared announcement, navigation header, footer banner, and footer socials. Edit `src/templates/layout/announcement.mjs`, `src/templates/layout/header.mjs`, and `src/templates/layout/footer.mjs` once; `src/templates/layout.mjs` assembles them. Never edit generated regions in `public/`. Preserve the generated include comments as diagnostic boundaries, and keep the organization-social placeholder inside the existing footer container. The comments retain their legacy `all-page-template/*.html` labels; those labels are not maintained source paths.

Use explicit `.html` filenames for internal links, with extensionless production canonical URLs. Keep page-specific notices inside `<main>`. Discord, Instagram, and TikTok stay in the footer in normal flow. The homepage alone retains floating socials and `socials.js` behavior; the build derives its accounts from the completed footer. Shared CSS and browser JavaScript live in `src/static/` and keep their existing public URLs.

The `server-error` page key generates `500.html`; `home` generates `index.html` and `not-found` generates `404.html`. The explicit page registry in `scripts/build.mjs` uses page renderers in `src/templates/pages/`. HTML structure and decorative markup belong in readable JavaScript template literals. JSON owns structured records and short copy; Markdown owns longer prose. Do not duplicate content as renderer fallbacks. Add pages deliberately through the registry and `data/pages.json`, rather than discovering HTML in output. Eight pages are static; the staff dashboard uses `delivery: "function"`, is excluded from public output and the sitemap, and remains noindex.

Run `node scripts/build.mjs` after every source edit. The build checks layout order, counts, navigation `aria-current`, footer socials, IDs, local destinations, and asset references. Check appearance and mobile interactions separately.

## Local preview

Use the pinned Node version in `.node-version` (Node 24), then run `npm ci` and `node scripts/build.mjs` from the repository root. A fresh checkout has no `public/` until it is built. Rebuild after source edits; there is no watch server. On Windows PowerShell with restricted script execution, use `npm.cmd ci`.

### VS Code Live Server

This is Ahsan's (Deadlyfalcon426) preferred version for local, human testing. Install the [VS Code Live Server extension](https://marketplace.visualstudio.com/items?itemName=ritwickdey.LiveServer) to preview changes in a browser.

Open the repository folder (`Suricate-Site`) in VS Code. The workspace setting in `.vscode/settings.json` sets `liveServer.settings.root` to `/public`, so Live Server serves the website instead of a listing of repository files.

If Live Server is already running, stop it using the status bar, then click **Go Live** again. Open the server's root URL (usually **http://127.0.0.1:5500/**); do not add `/public` to the URL. You can also open `public/index.html` with **Open with Live Server**.

This follows Live Server's documented [server root setting](https://github.com/ritwickdey/vscode-live-server/blob/master/docs/settings.md). Keep the repository folder as the VS Code workspace root so `/public` resolves correctly.

### Python alternative

From the repository root, start a static server with Python:

```sh
python -m http.server 3000 --directory public
```

Open **http://localhost:3000/**. On systems where Python is named `python3`, use that command instead.

Use a local server for previewing the complete site: some links and asset paths start with `/` and expect the site to be served from a web root.

Internal page links use explicit `.html` filenames so navigation works with both Live Server and Python's basic server. For example, open **http://localhost:3000/collection.html**, **http://localhost:3000/animals.html**, or **http://localhost:3000/updates.html**. Canonical metadata keeps the production URLs without the extension. Neither static preview executes Pages Functions, protects staff routes, or handles authentication. See [Authentication and staff access](#authentication-and-staff-access) for runtime setup and limitations.

The public Team page is available locally at `/team.html` and uses `/team` as its production canonical URL. Cloudflare permanently redirects the exact legacy paths `/staff` and `/staff.html` to `/team` through `src/static/_redirects`. The root `src/static/_routes.json` excludes only `/staff`, `/staff.html`, `/team`, and `/team.html` from Functions; `/staff/dashboard` and other staff subroutes retain Functions middleware. Basic local static servers do not process Cloudflare redirects. Verify anonymous Team access and both legacy redirects on a Cloudflare preview.

## Files and structure

| Path | Purpose |
| --- | --- |
| `data/site.json` | Production origin, shared site metadata, homepage structured data (`{origin}` URL placeholders) |
| `data/pages.json` | All page paths, titles, descriptions, optional SEO metadata, canonical flags, sitemap eligibility, and maintained dates |
| `data/pages/*.json` | Short page copy |
| `data/animals.json`, `data/faqs.json` | Ordered animal cards and Markdown FAQ answers |
| `data/staff.json`, `data/staff-order.json` | Staff profiles keyed by stable ID and a separate display-order array |
| `data/socials.json` | Ordered organization social accounts |
| `content/home/`, `content/checkout/` | Longer Markdown prose grouped by recognizable section |
| `content/updates.json`, `content/updates/*.md` | Ordered update metadata and Markdown bodies |
| `src/templates/document.mjs`, `src/templates/layout.mjs` | Document/head and shared layout assembly |
| `src/templates/layout/`, `src/templates/pages/` | Shared layout parts and one renderer per page |
| `src/static/` | Maintained CSS, browser JS, images, icons and photos, copied without bundling or renaming |
| `src/static/assets/staff/`, `src/static/assets/social-logos/` | Supplied staff photos and supported social-platform SVGs |
| `scripts/build.mjs`, `scripts/render-*.mjs`, `scripts/validate-site.mjs` | Build orchestration, renderers and validation |
| `scripts/*.test.mjs` | Source-only build, layout, staff, social and content regression tests |
| `package.json`, `package-lock.json`, `.node-version` | Build/test commands, locked dependencies and pinned Node version |
| `.vscode/settings.json` | Live Server's `/public` preview root |
| `public/` | Disposable generated Cloudflare Pages output; ignored by Git |
| `functions/api/auth/` | Discord login/callback, session inspection, and logout Pages Functions |
| `functions/staff/dashboard/index.ts` | Private dashboard handler, importing build-generated HTML |
| `.suricate-generated/dashboard.js` | Ignored server-only HTML module; rebuild before bundling Functions or typechecking |
| `functions/staff/_middleware.ts` | Session/access checks for `/staff/*` resources |
| `src/server/auth.js` | Shared server-only cookie, HMAC, session, and staff-authorization helpers |
| `src/static/_routes.json`, `src/static/_redirects` | Cloudflare Function invocation rules and exact legacy Team redirects, copied into output |
| `tsconfig.json`, `functions/tsconfig.json`, `src/static/tsconfig.json`, `src/server/tsconfig.json` | Runtime-specific JS/TS checking and server editor configuration |
| `docs/archive/2026-11-05-project-status.html` | Retained historical article outside the published site |

Edit maintained sources only. Never recover maintained content from generated output. `src/static/script.js` and `store-header.js` remain retained collection implementations; current pages do not load them. Supporting pages use `pages.css`, the homepage uses `style.css`, and staff styling is loaded last from `staff.css`. Asset URLs remain unchanged.

Page source names map to generated files as follows. All page metadata and maintained modification dates belong in `data/pages.json`.

| Generated page | Renderer | Short copy | Additional content |
| --- | --- | --- | --- |
| `public/index.html` | `src/templates/pages/home.mjs` | `data/pages/home.json` | `content/home/*.md`, `data/faqs.json` |
| `public/animals.html` | `src/templates/pages/animals.mjs` | `data/pages/animals.json` | `data/animals.json` |
| `public/collection.html` | `src/templates/pages/collection.mjs` | `data/pages/collection.json` | — |
| `public/checkout.html` | `src/templates/pages/checkout.mjs` | `data/pages/checkout.json` | `content/checkout/*.md` |
| `public/team.html` | `src/templates/pages/team.mjs` | `data/pages/team.json` | `data/staff.json`, `data/staff-order.json`, `src/static/assets/staff/` |
| `public/updates.html` | `src/templates/pages/updates.mjs` | `data/pages/updates.json` | `content/updates.json`, referenced Markdown bodies |
| `public/404.html` | `src/templates/pages/not-found.mjs` | `data/pages/not-found.json` | — |

To add an update, append an object such as `{ "id": "project-news", "title": "Project news", "date": "2026-11-20", "bodyFile": "updates/project-news.md" }` to `content/updates.json`, then create that Markdown file. Updates render on `/updates.html`; no article URLs are created. An empty array renders the existing empty state. The build uses markdown-it CommonMark with raw HTML disabled. Links must use supplied HTTPS destinations, explicit local `.html` paths, or anchors. Static images belong in page templates. Update the maintained page modification date when changing published content.

## Maintaining staff profiles

For every staff-related task, follow this procedure. Profile content comes from `data/staff.json`, a top-level object keyed by stable staff ID. Display order comes only from `data/staff-order.json`, an array of those IDs; object key order has no effect on the page. Supplied photos belong in `src/static/assets/staff/`. Profiles are generated as complete HTML, visible without JavaScript or browser data requests.

1. Locate the person by their key in `data/staff.json`, for example `staff['kyle-y']`. Each value requires `name`, `roles`, `photo`, and `socials`; the object key is the ID, so do not add a redundant `id` field. Preserve other supplied data, including `UID` used by the server-side lookup. Use one record per person, even when they hold multiple roles. New IDs are based on names, such as `ahsan-mohammed`, and must be globally unique lowercase IDs using letters, numbers, and hyphens, starting with a letter. Keep the ID stable if a person's display name later changes.
2. Supply a nonempty ordered `roles` array of nonempty strings. Titles are rendered directly from JSON as a smaller `<h3>` immediately under the person's `<h2>` name. One role appears alone, two are joined with `and`, and three or more use commas and a final `, and`. Preserve the supplied role strings in `data/staff.json`, including lead and specialist titles; do not infer or invent roles. There are no role sections or empty-role headings.
3. Preserve roster size, roles, and ordering unless requested. To add a supplied person, add a new keyed record without replacing another profile or adding filler entries, and insert their ID into `data/staff-order.json`, keeping co-founders first and Ahsan Mohammed last. Each staff ID must appear exactly once in that array: missing, duplicate, and unknown IDs fail the build. Reorder cards by moving IDs in this array; it is never randomized at build time. To remove a person, remove their keyed record and their order entry; remove photos only if requested and unused.
4. Use only supplied names, links, and photos. `socials` is an ordered array of zero or more `{ "platform": "instagram", "url": "https://www.instagram.com/supplied-account/", "title": "Supplied member name on Instagram" }` objects. Every entry requires a supported platform, absolute HTTPS URL, and nonempty accessible title. The shared renderer escapes titles as icon image `alt` text, providing each link's accessible name. Staff links open in the same tab. Repeated platforms are supported and array order is preserved; legacy URL strings and unknown platforms fail validation. Use `socials: []` when no links are supplied; no filler icons or social container are rendered.
5. Use one supplied photo per person, preferably an optimized square 600 by 600 WebP. Store it in `src/static/assets/staff/`, name it after the stable person ID, such as `ahsan-mohammed.webp`, and set `photo` to the browser URL `/assets/staff/ahsan-mohammed.webp` (without `src/static/` or `public/`). JPG, JPEG, PNG, WebP, and AVIF are supported, with letters, numbers, underscores, and hyphens in filenames. Never invent or download portraits. When no photo is supplied, set `photo` to `/assets/staff/no_pfp_available.jpg`, the shared default profile image; do not use `null`. Supplied images have descriptive alt text, explicit dimensions, square cropping, and lazy loading. Preserve existing supplied filenames during unrelated edits; use the stable ID for new photo filenames.
6. Run `node scripts/build.mjs` before previewing or handing off a staff change. Never manually edit between `<!-- STAFF PROFILES START -->` and `<!-- STAFF PROFILES END -->` in `public/team.html`. Maintain the heading in `data/pages/team.json`, structure in `src/templates/pages/team.mjs`, styles in `src/static/staff.css`, and metadata in `data/pages.json`. Shared layout comes from `src/templates/layout/`. Commit maintained sources and requested assets, never generated HTML.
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
- **Template/layout errors:** correct the maintained renderers and preserve the generated diagnostic boundaries; do not hand-edit output.

Run renderer/build regression checks after changing renderers or validation:

```sh
npm test
```

The optional `UID` field connects a profile to Discord authentication; see [Authentication and staff access](#authentication-and-staff-access). A public profile without a matching string UID cannot sign in. Changing UIDs changes access as well as profile data, so verify supplied Discord IDs before editing them.

## Maintaining shared social links

**Tip:** Staff, footer, and homepage floating socials use one standardized link template from `scripts/render-socials.mjs`. Every anchor gets `.social-link` for shared sizing and icon styling in `src/static/socials.css`; container selectors handle spacing, hover, and focus appearance. Reuse this renderer when adding social links, then regenerate with `node scripts/build.mjs`.

Edit organization accounts once in `data/socials.json`, an ordered array of the same `{ platform, url, title }` objects used by staff. Preserve supplied titles, including the new-tab notice. Each title becomes HTML-escaped icon image `alt` text and supplies the link accessible name; social anchors have no redundant `aria-label`. Organization links open in a new tab with `rel="noopener noreferrer"`; staff links open in the same tab. An empty array renders no anchors. Links are generated as complete HTML without browser-side JSON fetching.

Keep footer structure in `src/templates/layout/footer.mjs` and exactly one `<!-- ORGANIZATION SOCIALS -->` placeholder inside its existing social container. The build renders organization links into that placeholder and reuses the completed footer social markup for the homepage-only floating bar. Never edit generated page includes or add floating socials to supporting pages. Shared 44 by 44 link areas and 28 by 28 icons are styled in `src/static/socials.css`; context selectors retain spacing, hover, and focus behavior.

Supported platforms are `discord`, `github`, `instagram`, `linkedin`, `tiktok`, `tumblr`, and `youtube`. To support another platform, add it to the single `supportedPlatforms` list in `scripts/render-socials.mjs`, supply its SVG in `src/static/assets/social-logos/`, and update the renderer tests and this list. The build verifies each referenced SVG under the maintained static assets directory. It does not infer platforms from URL hostnames.

Run `node scripts/build.mjs` and commit the maintained sources after changing either social data source, templates, or renderers. Validation finishes before the staged site replaces published output. Internal refactors that preserve public content retain sitemap modification dates. Preview desktop/mobile layout, keyboard focus, homepage floating visibility, and pages with JavaScript disabled separately from the automated regression checks.

## JavaScript, JSDoc, and TypeScript

JavaScript with JSDoc and TypeScript can coexist; existing files do not need to be renamed. Use the pinned Node 24 version and install the locked development tools with `npm ci` (or `npm.cmd ci` in restricted Windows PowerShell). No global TypeScript installation is needed.

```sh
npm run typecheck
node scripts/build.mjs
npm test
```

`npm run typecheck` checks all three environments and exits nonzero if any reports errors. It emits no JavaScript and runs separately from the site build and regression tests. At this branch's current state, the Functions configuration passes, but the Node and browser configurations report existing errors, including broad JSDoc object types, unknown caught errors, nullable DOM access, and colliding globals in classic browser scripts. Installing the checker does not mean all existing source files pass strict checking.

| Configuration | Sources and runtime types |
| --- | --- |
| `tsconfig.json` | Build scripts, tests, and templates, with Node 24 types, NodeNext import rules, and shared strict options |
| `src/static/tsconfig.json` | Browser assets, with DOM types; this configuration is excluded from published output |
| `functions/tsconfig.json` | Pages Functions and `src/server/` helpers, with Cloudflare Workers types and bundler import rules |

All configurations enable `allowJs`, `checkJs`, and `noEmit`, so JSDoc continues to supply types for JavaScript. Add new source directories to the appropriate configuration. Keep runtime-specific code in its corresponding directory; Node globals are not automatically available in browser or Cloudflare files.

Shared options also enable `strict`, `noImplicitReturns`, `noUnusedLocals`, `noUnusedParameters`, `verbatimModuleSyntax`, consistent filename casing, JSON module resolution, and an ES2022 target. Describe JavaScript parameters and return values with JSDoc; use interfaces and type annotations in `.ts` files. Type declarations do not validate runtime input: cookies, OAuth responses, and environment bindings still need explicit checks.

The small `src/server/tsconfig.json` extends the Functions configuration so editors discover the same Cloudflare types when a server helper is opened directly. TypeScript 6 is used for compatibility with VS Code's workspace TypeScript language service.

Node 24 can run `.ts` files containing removable type syntax directly, for example `node scripts/example.ts`. Use explicit file extensions for relative imports, including `.ts` when importing an actual TypeScript file, and use `import type` for type-only imports. `erasableSyntaxOnly` rejects syntax requiring JavaScript generation, such as enums and constructor parameter properties. Node ignores `tsconfig.json` at runtime and does not check types; run `npm run typecheck` separately. Path aliases and TypeScript syntax transforms are not configured. Existing scripts and tests remain `.mjs`; the test command currently discovers `scripts/*.test.mjs`. See [Node TypeScript support](https://nodejs.org/docs/latest-v24.x/api/typescript.html).

Cloudflare Pages supports `.ts` Functions without a dashboard toggle or a separate TypeScript compilation step in the static build. Runtime declarations are installed through `@cloudflare/workers-types`; new handlers can use the available `PagesFunction<Env>` type, with an `Env` interface describing their actual bindings. Types do not create bindings, supply secrets, or enable `nodejs_compat`. No Wrangler configuration or account settings are introduced by this setup. If deployment bindings or compatibility settings are later maintained locally, prefer [Wrangler-generated runtime and Env types](https://developers.cloudflare.com/pages/functions/typescript/) that match them.

Browser scripts remain JavaScript. The static build copies assets unchanged and rejects `.ts` files in published output, so browser TypeScript needs a deliberate compilation step producing `.js` before it can be shipped. The current setup provides checking only.

VS Code is configured to find the workspace TypeScript installation. Accept its workspace-version prompt, or run **TypeScript: Select TypeScript Version** and choose **Use Workspace Version** when editing a JS/TS file. The existing Live Server root remains `public/`; use a Pages-aware development server when testing Functions because Live Server only serves static assets.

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

Keep credentials in Cloudflare settings or ignored local `.dev.vars` files, never in committed data, templates, browser JS, or URLs. `.env*` and `.dev.vars*` are ignored except example/template filenames; no environment template, environment loader, or Wrangler deployment configuration is supplied. Wrangler and Playwright are development dependencies; `npm run dev:pages` builds the site and starts a local HTTPS Pages runner. `data/site.json` configures public build URLs only; it does not supply runtime OAuth bindings or the logout origin check.

To exercise the backend locally, build `public/` and run `npm run dev:pages` from the repository root, with local bindings in an ignored `.dev.vars` file. Register a matching callback URI in Discord and verify cookie behavior with the runner/browser: the auth cookies always require Secure and are not relaxed for development. Static Live Server/Python previews cannot verify this flow. Check auth cookies, callbacks, middleware, public Team access, legacy redirects, and cache headers on an appropriately configured Cloudflare preview; account settings are not validated by the build.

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

Keep authentication and authorization on the server and reuse the shared verifier. Preserve OAuth state validation, HMAC verification before payload use, expiry checks, roster checks, cookie flags, and non-cacheable private responses. Treat `UID` as a supplied Discord identifier string, not a JavaScript number; keep mappings unique and review them as access-control changes. The staff renderer validates profile content and ordering but does not validate UID format or uniqueness; lookup returns the first matching UID in object iteration order. UID values are bundled with server code and are not rendered into public profile cards or copied as a public JSON file.

Current limitations and review concerns:

- The dashboard is for identity and integration testing only. No editing APIs, GitHub write integration, or permission matrix is implemented. The editing proposal in [the Functions README](functions/README.md) remains future work.
- Discord response fields are read as `result.access_token ?? null` and `result.id ?? null` without explicit nonempty-string schema validation. UID lookup subsequently rejects non-string or empty IDs, but token response validation is incomplete.
- Session logout is browser-local only, and callback error paths retain temporary state as described above.
- `npm test` includes direct auth/session/middleware tests with mocked Discord responses. `npm run test:integration` exercises actual Pages routing, middleware, session inspection, logout, and browser UI with locally signed sessions. Live Discord OAuth still needs the manual smoke test above. Type checking is not a security or integration test; existing unrelated diagnostics remain.
- Review of the current roster found 10 UID mappings, all nonempty strings with no duplicates; the regression suite checks this invariant. Login's missing-configuration response lacks `Cache-Control: no-store`, unlike its successful response; this pre-existing behavior is reported without changing the endpoint.

## Build and hosting

Public pages are static assets; staff authentication and middleware execute as Cloudflare Pages Functions. Node is used for local tooling and the static build, not as the deployed backend runtime. `markdown-it` is the only direct build dependency. The lockfile is committed; use `npm ci` for local and CI setup. `.node-version` pins Node 24.22.0; the supported build major is Node 24.

```sh
npm ci
node scripts/build.mjs
npm test
```

`node scripts/build.mjs` is the single build entry point. It:

1. Loads and validates JSON, Markdown, dates, page paths, social links, photos and source files.
2. Renders eight public pages and the private dashboard shell from the explicit registry, and copies only `src/static/` into a fresh staging directory outside `public/`.
3. Generates sitemap and robots files using the production origin in `data/site.json` and the maintained dates in `data/pages.json`. Dates do not change on rebuild. Checkout, 404, and 500 retain their noindex directives and stay out of the sitemap.
4. Validates all staged pages, IDs, layouts, local links and referenced files, then replaces `public/`, writes `.suricate-generated/dashboard.js` for Functions bundling, and removes stale output. The dashboard module contains only the anonymous shell, with no roster or identity, and is never copied to `public/`. Validation failure exits nonzero and preserves previous output. A publication rename failure restores the previous output when possible; an unrecoverable backup stays in its staging directory for recovery.

The sitemap includes image entries for local JPG/JPEG, PNG, WebP, AVIF, and GIF images in each listed page's rendered main content, including homepage artwork and public Team portraits. Repeated image URLs appear once per page; shared header/footer images, social icons, and the missing-profile-photo placeholder are excluded. Image entries follow the rendered content automatically on rebuild. Page URLs and `lastmod` dates still come from `data/pages.json`; sitemap-only changes do not change the pages' maintained dates.

Builds never read content from `public/`. They publish the root `_routes.json` deployment configuration, but no content JSON, Markdown, templates, backend code, dependencies, credentials, or dotfiles. Source/output paths are fixed and confined to the workspace; output symlinks and symlinked source trees are rejected. Stable ordering and UTF-8 output make repeated builds deterministic. Browser behavior and pages without JavaScript remain static HTML.

For the existing Cloudflare Pages project, retain:

| Setting | Value |
| --- | --- |
| Framework preset | None |
| Build command | `node scripts/build.mjs` |
| Build output directory | `public` |
| Project root | Repository root |

Keep dependency installation enabled in Cloudflare Pages so it installs `package-lock.json` dependencies before the build; no skip-install variable is needed. Confirm the pinned Node version and dependency-install step in the next Cloudflare preview build log. [Cloudflare build configuration](https://developers.cloudflare.com/pages/configuration/build-configuration/) documents the separate build-command and output-directory settings. Local source-only fixture tests exercise the same build but cannot verify account-side deployment settings. No hosting settings or production deployment are changed by this migration.

Change the production origin once in `data/site.json` to regenerate canonical, social, structured-data, sitemap and robots URLs. The static build requires no credentials or remote content fetches. Pages deploys the root `functions/` separately from `public/`; auth requires runtime bindings and makes server-side Discord requests. See [Authentication and staff access](#authentication-and-staff-access) for configuration, dashboard testing, and remaining editing limitations.

## Content and launch status

The conservation pledge is **50% of net profit**, not half of revenue or the purchase price. The planned donation goal is **$10,000**: $3,000 for Rainforest Trust, $3,000 for Center for Biological Diversity, $2,000 for Wild Ones, and $2,000 for Conserve Wildlife Foundation of New Jersey. These are planned recipients, not claimed partners or endorsements. No verified sales or donation totals are presented, and financial reports and receipts are not yet published.

## Before selling
Replace concept artwork with approved product photography and original print designs. Add verified product specifications, prices, inventory, fulfillment, contact information, privacy/return/shipping policies, and a real checkout integration. Test the complete purchase flow before enabling sales. Publish financial reports and donation receipts when ready. Confirm all public commitments and intended recipient names before launch.

## Document interpretation
Source: Project-Suricate.pdf and Project_Suricate_Logo.jpg supplied by the user.
The document commits 50% of net profit to conservation and gives planned recipient goals of $3,000, $3,000, $2,000, and $2,000. It inconsistently calls financial reporting weekly and every two weeks, so this site labels the schedule as being finalized. No actual donations, sales, memberships, charitable status, or endorsements are asserted. Internal team rosters and sales quotas are intentionally omitted from the public site. The six garments in the retained collection code are illustrative concepts created for this website from species listed in the plan, not final supplied products or currently displayed merchandise.
