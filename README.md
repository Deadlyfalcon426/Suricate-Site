# Project Suricate

A responsive static website for a wildlife-inspired apparel project, built with HTML, CSS, and browser JavaScript.

Site: **https://projectsuricate.studio/**

Clothing is coming soon. Checkout uses a hosted Stripe sandbox for testing only; no production payments or order backend are connected.

## Setup and local preview

Use the Node version pinned in `.node-version` (24.22.0), then run from the repository root:

```sh
npm ci
node scripts/build.mjs
npm test
```

On Windows PowerShell with restricted script execution, use `npm.cmd` in place of `npm`.

The build generates `public/`, which is absent on a fresh checkout. Rebuild after source edits; there is no watch server. Use a local server because root-relative links and assets expect a site root:

- **VS Code Live Server:** Ahsan Mohammed's, Deadlyfalcon426's preferred option for local, human testing, in order to visualize changes. For this, you need the VS code extension: https://marketplace.visualstudio.com/items?itemName=ritwickdey.LiveServer Open the repository folder as the workspace and click **Go Live**. `.vscode/settings.json` sets the server root to `/public`. Restart an existing server after changing that setting. Open the root URL, usually **http://127.0.0.1:5500/**, without `/public`.
- **Python:** run `python -m http.server 3000 --directory public` and open **http://localhost:3000/**. Use `python3` if that is your installed command.

Preview page URLs use explicit filenames, such as `/animals.html`. These static servers do not execute Pages Functions.

## Files and editing

Edit maintained sources only. `public/` is disposable generated output, ignored by Git; never edit it or recover maintained content from it.

| Path | Purpose |
| --- | --- |
| `data/site.json` | Production origin, shared metadata, and homepage structured data |
| `data/pages.json` | Page paths, titles, SEO metadata, canonical/sitemap flags, and maintained dates |
| `data/pages/` | Short copy, with one JSON file per page key |
| `data/animals.json`, `data/faqs.json` | Ordered animal cards and FAQ questions with Markdown answers |
| `data/staff.json`, `data/socials.json` | Ordered staff profiles and organization social links |
| `content/` | Longer Markdown prose; update records in `content/updates.json` reference bodies under `content/updates/` |
| `src/templates/` | Document/head assembly, shared layout, and page renderers |
| `src/static/` | CSS, browser JavaScript, images, icons, and photos, copied without bundling or renaming |
| `scripts/` | Build, renderers, validation, and regression tests |
| `functions/` | Reserved backend outside the published assets; see [functions/README.md](functions/README.md) |

Each page key has a renderer in `src/templates/pages/` and short copy in `data/pages/`. Keys map to matching `.html` filenames except `home` → `index.html`, `not-found` → `404.html`, and `server-error` → `500.html`. Add pages through the explicit registry in `scripts/build.mjs` and `data/pages.json`.

Keep HTML structure in template literals, structured records and short copy in JSON, and longer prose in Markdown. Do not duplicate content as renderer fallbacks. Preserve record order. When public content changes, update the affected page's `updated` date in `data/pages.json`; content-preserving refactors retain dates.

To add an update, append a record such as `{ "id": "project-news", "title": "Project news", "date": "2026-11-20", "bodyFile": "updates/project-news.md" }` to `content/updates.json` and create the referenced file under `content/`. Updates render together on `/updates.html`; an empty array displays the empty state. Markdown uses CommonMark with raw HTML disabled. Links must use HTTPS destinations, explicit root-relative `.html` paths, or anchors. Images belong in static assets and page templates.

Current navigation and theme switching use `src/static/header.js`; homepage floating socials use `src/static/socials.js`. The unused collection scripts `src/static/script.js` and `src/static/store-header.js`, with related styles in `src/static/style.css` and `src/static/socials.css`, are retained for possible reuse. No current page loads those collection scripts; review their expected markup, navigation, and checkout behavior before reusing them.

## Required layout for every page

Every page, including checkout, 404, and 500, must have the shared announcement banner and navigation header above `<main>`, plus the shared footer banner and footer socials below it.

- Edit `announcement.mjs`, `header.mjs`, and `footer.mjs` in `src/templates/layout/`; `src/templates/layout.mjs` assembles them for all pages. Preserve generated include comments as diagnostic boundaries. Their legacy `all-page-template/*.html` labels are not source paths.
- Keep exactly one `<!-- ORGANIZATION SOCIALS -->` placeholder inside the existing footer social container. Discord, Instagram, and TikTok remain in the footer in normal document flow. Only the homepage has floating socials; the build derives those accounts from the completed footer. Preserve `socials.js` behavior.
- Reuse shared styles and behavior in `src/static/header.css`, `src/static/header.js`, `src/static/socials.css`, and `src/static/socials.js`. Keep page-specific notices inside `<main>`.
- Use explicit `.html` filenames for internal links. Production canonical URLs remain extensionless.

Rebuild after changes to refresh every page and navigation `aria-current`. The build validates layout structure; check appearance and mobile interactions separately.

## Maintaining staff profiles

Edit `data/staff.json` and supplied photos in `src/static/assets/staff/`. Profiles render as complete HTML without browser-side data requests.

1. Use one object per person in the ordered top-level `members` array, with `id`, `name`, `roles`, `photo`, and `socials`. IDs must be unique, name-based lowercase letters/numbers separated by hyphens, starting with a letter. Keep IDs stable when display names change.
2. Preserve roster size, roles, and order unless requested. Add supplied people without replacing anyone or adding filler entries; keep co-founders first and Ahsan Mohammed last. Remove photos only if requested and unused.
3. Keep `roles` a nonempty ordered array of supplied, nonempty strings. Names remain the primary `<h2>` card headings, with role `<h3>` subtitles directly underneath in one continuous grid; do not introduce role sections or invent titles.
4. Use only supplied names, links, and photos. `socials` follows the [shared social format](#maintaining-shared-social-links); use `[]` when no links are supplied. Staff links open in the same tab.
5. Store one supplied photo per person, named after their stable ID, preferably an optimized square 600 × 600 WebP. JPG, JPEG, PNG, WebP, and AVIF are supported; filenames allow letters, numbers, underscores, and hyphens. Use browser URLs such as `/assets/staff/person-name.webp`. Preserve existing filenames during unrelated edits. When no photo is supplied, use `/assets/staff/no_pfp_available.jpg`, never `null`. Do not invent or download portraits. Preserve descriptive alt text, explicit dimensions, square cropping, and lazy loading.

Member example (replace with supplied details):

```json
{
  "id": "person-name",
  "name": "Supplied person name",
  "roles": ["Artist"],
  "photo": "/assets/staff/no_pfp_available.jpg",
  "socials": []
}
```

The page heading lives in `data/pages/staff.json`, structure in `src/templates/pages/staff.mjs`, and styles in `src/static/staff.css`. Update the staff entry's maintained date in `data/pages.json` when public content changes. Never edit the generated profile region in `public/staff.html`.

Rebuild and run tests before handing off changes. Validation reports missing fields, invalid/duplicate IDs, invalid social records, missing photos, and layout errors; correct the sources and rerun. Preview desktop, tablet, and mobile grids, subtitle wrapping, keyboard focus, the shared mobile menu, and profiles with JavaScript disabled. Preserve the shared layout and Staff navigation link.

## Maintaining shared social links

Organization accounts live in `data/socials.json`; staff accounts live in each member's `socials` array. Both use ordered arrays of objects with exactly `platform`, `url`, and `title`:

```json
{
  "platform": "instagram",
  "url": "https://www.instagram.com/supplied-account/",
  "title": "Supplied account on Instagram"
}
```

Use supplied absolute HTTPS URLs and nonempty accessible titles. Preserve supplied titles, including new-tab notices for organization links. Repeated platforms retain array order; an empty array renders no links. Legacy URL strings and unknown platforms fail validation.

Supported platforms: `discord`, `github`, `instagram`, `linkedin`, `tiktok`, `tumblr`, and `youtube`. To add one, update the single `supportedPlatforms` list in `scripts/render-socials.mjs`, supply its SVG under `src/static/assets/social-logos/`, and update renderer tests and this list. Platforms are explicit, never inferred from hostnames.

Reuse `scripts/render-socials.mjs` for complete build-time HTML, with `.social-link` styling in `src/static/socials.css`; do not fetch social JSON in the browser. Titles become escaped icon alt text and accessible link names. Staff links open in the same tab; footer and homepage floating links open in a new tab with `rel="noopener noreferrer"`. Edit organization accounts once, then rebuild both footer and floating links.

## Validation and hosting

After changes to site sources or build logic, run `node scripts/build.mjs` and `npm test`. Commit maintained sources and requested assets, never generated output. Documentation-only edits need path/link checks.

The build validates content, dates, social records, photos, layout, IDs, local links, and asset references before replacing `public/`. Validation failures preserve previous output. Preview desktop/mobile appearance, keyboard navigation, homepage floating socials, and pages with JavaScript disabled separately.

Node runs only at build time; `markdown-it` is the only direct build dependency. The build publishes rendered HTML, static assets, sitemap, and robots files, without source content, templates, dependencies, or backend code. Checkout and error pages remain noindex and excluded from the sitemap. Set the production origin once in `data/site.json` to regenerate canonical, social, structured-data, sitemap, and robots URLs.

The sitemap includes image entries for local JPG/JPEG, PNG, WebP, AVIF, and GIF images in each listed page's rendered main content, including homepage artwork and staff portraits. Repeated image URLs appear once per page; shared header/footer images, social icons, and the missing-profile-photo placeholder are excluded. Image entries follow the rendered content automatically on rebuild. Page URLs and `lastmod` dates still come from `data/pages.json`; sitemap-only changes do not change the pages' maintained dates.

Use these settings for the existing Cloudflare Pages project:

| Setting | Value |
| --- | --- |
| Framework preset | None |
| Build command | `node scripts/build.mjs` |
| Build output directory | `public` |
| Project root | Repository root |

Keep dependency installation enabled so the locked dependencies install before building, and verify Node matches `.node-version` in preview build logs. The deployed site needs no runtime credentials or remote content fetches. Authentication and editing APIs are not implemented; see [functions/README.md](functions/README.md).
