# Project Suricate

A responsive static website for a wildlife-inspired apparel project, built with HTML, CSS, and browser JavaScript.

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
- **Error page (`public/404.html`)**: a simple page with a homepage return link. It also serves as the custom missing-page template on Cloudflare Pages.

Every page must use the shared announcement banner, navigation header, footer banner, and footer social bar described below, including checkout and error pages. The shared sources live in `src/templates/layout/` and are assembled into every page by the build.

The previous collection implementation is retained in `src/static/script.js` and `src/static/store-header.js` for possible reuse when clothing previews return. No current HTML page loads either script. They contain six SVG garment concepts, collection filters, browser-local favorites, and earlier navigation and cart-unavailable behavior. Their matching collection and favorites styles remain in `src/static/style.css`, and `src/static/socials.css` retains a favorites-notification positioning rule. These remaining styles and documentation references do not mean the scripts execute on the current site.

The retained garment illustrations are concepts, not final artwork or product photography. Reusing the scripts requires restoring or adapting their expected page markup and reviewing their old navigation and checkout behavior. Current mobile navigation and theme switching use `src/static/header.js`; the homepage floating social bar uses `src/static/socials.js`. Fonts load from Google Fonts, with local font fallbacks.

## Required layout for every page

Every page, including checkout and 404, is assembled from the shared announcement, navigation header, footer banner, and footer socials. Edit `src/templates/layout/announcement.mjs`, `src/templates/layout/header.mjs`, and `src/templates/layout/footer.mjs` once; `src/templates/layout.mjs` assembles them. Never edit generated regions in `public/`. Preserve the generated include comments as diagnostic boundaries, and keep the organization-social placeholder inside the existing footer container. The comments retain their legacy `all-page-template/*.html` labels; those labels are not maintained source paths.

Use explicit `.html` filenames for internal links, with extensionless production canonical URLs. Keep page-specific notices inside `<main>`. Discord, Instagram, and TikTok stay in the footer in normal flow. The homepage alone retains floating socials and `socials.js` behavior; the build derives its accounts from the completed footer. Shared CSS and browser JavaScript live in `src/static/` and keep their existing public URLs.

The explicit seven-page registry in `scripts/build.mjs` uses page renderers in `src/templates/pages/`. HTML structure and decorative markup belong in readable JavaScript template literals. JSON owns structured records and short copy; Markdown owns longer prose. Do not duplicate content as renderer fallbacks. Add pages deliberately through the registry and `data/pages.json`, rather than discovering HTML in output.

Run `node scripts/build.mjs` after every source edit. The build checks layout order, counts, navigation `aria-current`, footer socials, IDs, local destinations, and asset references. Check appearance and mobile interactions separately.

## Local preview

Use the pinned Node version in `.node-version` (Node 24), then run `npm ci` and `node scripts/build.mjs` from the repository root. A fresh checkout has no `public/` until it is built. Rebuild after source edits; there is no watch server. On Windows PowerShell with restricted script execution, use `npm.cmd ci`.

### VS Code Live Server

This is Ahsan's (Deadlyfalcon426) preferred version for local, human testing. It will open it up in your browser for simple viewing.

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

Internal page links use explicit `.html` filenames so navigation works with both Live Server and Python's basic server. For example, open **http://localhost:3000/collection.html**, **http://localhost:3000/animals.html**, or **http://localhost:3000/updates.html**. Canonical metadata keeps the production URLs without the extension. Neither static preview executes future Pages Functions.

The public Team page is available locally at `/team.html` and uses `/team` as its production canonical URL. Cloudflare permanently redirects the exact legacy paths `/staff` and `/staff.html` to `/team` through `src/static/_redirects`. The root `src/static/_routes.json` excludes only `/staff`, `/staff.html`, `/team`, and `/team.html` from Functions; `/staff/dashboard` and other staff subroutes retain Functions middleware. Basic local static servers do not process Cloudflare redirects. Verify anonymous Team access and both legacy redirects on a Cloudflare preview.

## Files and structure

| Path | Purpose |
| --- | --- |
| `data/site.json` | Production origin, shared site metadata, homepage structured data (`{origin}` URL placeholders) |
| `data/pages.json` | All seven page paths, titles, descriptions, optional SEO metadata, canonical flags, sitemap eligibility, and maintained dates |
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
| `functions/` | Reserved backend outside the published assets |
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

`npm run typecheck` checks all three environments and exits nonzero if any reports errors. It emits no JavaScript and runs separately from the site build and regression tests. Existing source diagnostics, including unfinished handlers, remain visible; installing the checker does not mean all existing source files already pass strict checking.

| Configuration | Sources and runtime types |
| --- | --- |
| `tsconfig.json` | Build scripts, tests, and templates, with Node 24 types, NodeNext import rules, and shared strict options |
| `src/static/tsconfig.json` | Browser assets, with DOM types; this configuration is excluded from published output |
| `functions/tsconfig.json` | Pages Functions and `src/server/` helpers, with Cloudflare Workers types and bundler import rules |

All configurations enable `allowJs`, `checkJs`, and `noEmit`, so JSDoc continues to supply types for JavaScript. Add new source directories to the appropriate configuration. Keep runtime-specific code in its corresponding directory; Node globals are not automatically available in browser or Cloudflare files.

The small `src/server/tsconfig.json` extends the Functions configuration so editors discover the same Cloudflare types when a server helper is opened directly. TypeScript 6 is used for compatibility with VS Code's workspace TypeScript language service.

Node 24 can run `.ts` files containing removable type syntax directly, for example `node scripts/example.ts`. Use explicit file extensions for relative imports, including `.ts` when importing an actual TypeScript file, and use `import type` for type-only imports. `erasableSyntaxOnly` rejects syntax requiring JavaScript generation, such as enums and constructor parameter properties. Node ignores `tsconfig.json` at runtime and does not check types; run `npm run typecheck` separately. Path aliases and TypeScript syntax transforms are not configured. Existing scripts and tests remain `.mjs`; the test command currently discovers `scripts/*.test.mjs`. See [Node TypeScript support](https://nodejs.org/docs/latest-v24.x/api/typescript.html).

Cloudflare Pages supports `.ts` Functions without a dashboard toggle or a separate TypeScript compilation step in the static build. Runtime declarations are installed through `@cloudflare/workers-types`; new handlers can use the available `PagesFunction<Env>` type, with an `Env` interface describing their actual bindings. Types do not create bindings, supply secrets, or enable `nodejs_compat`. No Wrangler configuration or account settings are introduced by this setup. If deployment bindings or compatibility settings are later maintained locally, prefer [Wrangler-generated runtime and Env types](https://developers.cloudflare.com/pages/functions/typescript/) that match them.

Browser scripts remain JavaScript. The static build copies assets unchanged and rejects `.ts` files in published output, so browser TypeScript needs a deliberate compilation step producing `.js` before it can be shipped. The current setup provides checking only.

VS Code is configured to find the workspace TypeScript installation. Accept its workspace-version prompt, or run **TypeScript: Select TypeScript Version** and choose **Use Workspace Version** when editing a JS/TS file. The existing Live Server root remains `public/`; use a Pages-aware development server when testing Functions because Live Server only serves static assets.

## Build and hosting

The deployed site is static; Node is used only at build time. `markdown-it` is the only direct build dependency. The lockfile is committed; use `npm ci` for local and CI setup. `.node-version` pins Node 24.22.0; the supported build major is Node 24.

```sh
npm ci
node scripts/build.mjs
npm test
```

`node scripts/build.mjs` is the single build entry point. It:

1. Loads and validates JSON, Markdown, dates, page paths, social links, photos and source files.
2. Renders the explicit seven-page registry and copies only `src/static/` into a fresh staging directory outside `public/`.
3. Generates sitemap and robots files using the production origin in `data/site.json` and the maintained dates in `data/pages.json`. Dates do not change on rebuild. Checkout and 404 retain their noindex directives and stay out of the sitemap.
4. Validates all staged pages, IDs, layouts, local links and referenced files, then replaces `public/` and removes stale output. Validation failure exits nonzero and preserves previous output. A publication rename failure restores the previous output when possible; an unrecoverable backup stays in its staging directory for recovery.

Builds never read content from `public/`. They publish the root `_routes.json` deployment configuration, but no content JSON, Markdown, templates, backend code, dependencies, credentials, or dotfiles. Source/output paths are fixed and confined to the workspace; output symlinks and symlinked source trees are rejected. Stable ordering and UTF-8 output make repeated builds deterministic. Browser behavior and pages without JavaScript remain static HTML.

For the existing Cloudflare Pages project, retain:

| Setting | Value |
| --- | --- |
| Framework preset | None |
| Build command | `node scripts/build.mjs` |
| Build output directory | `public` |
| Project root | Repository root |

Keep dependency installation enabled in Cloudflare Pages so it installs `package-lock.json` dependencies before the build; no skip-install variable is needed. Confirm the pinned Node version and dependency-install step in the next Cloudflare preview build log. [Cloudflare build configuration](https://developers.cloudflare.com/pages/configuration/build-configuration/) documents the separate build-command and output-directory settings. Local source-only fixture tests exercise the same build but cannot verify account-side deployment settings. No hosting settings or production deployment are changed by this migration.

Change the production origin once in `data/site.json` to regenerate canonical, social, structured-data, sitemap and robots URLs. No runtime credentials or remote content fetches are required. Authentication and editing APIs remain future work; see `functions/README.md`.

## Content and launch status

The conservation pledge is **50% of net profit**, not half of revenue or the purchase price. The planned donation goal is **$10,000**: $3,000 for Rainforest Trust, $3,000 for Center for Biological Diversity, $2,000 for Wild Ones, and $2,000 for Conserve Wildlife Foundation of New Jersey. These are planned recipients, not claimed partners or endorsements. No verified sales or donation totals are presented, and financial reports and receipts are not yet published.

## Before selling
Replace concept artwork with approved product photography and original print designs. Add verified product specifications, prices, inventory, fulfillment, contact information, privacy/return/shipping policies, and a real checkout integration. Test the complete purchase flow before enabling sales. Publish financial reports and donation receipts when ready. Confirm all public commitments and intended recipient names before launch.

## Document interpretation
Source: Project-Suricate.pdf and Project_Suricate_Logo.jpg supplied by the user.
The document commits 50% of net profit to conservation and gives planned recipient goals of $3,000, $3,000, $2,000, and $2,000. It inconsistently calls financial reporting weekly and every two weeks, so this site labels the schedule as being finalized. No actual donations, sales, memberships, charitable status, or endorsements are asserted. Internal team rosters and sales quotas are intentionally omitted from the public site. The six garments in the retained collection code are illustrative concepts created for this website from species listed in the plan, not final supplied products or currently displayed merchandise.
