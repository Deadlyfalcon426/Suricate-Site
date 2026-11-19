# Project Suricate

A responsive static website for a wildlife-inspired apparel project, built with HTML, CSS, and browser JavaScript.

Site address: **https://projectsuricate.studio/**

The website introduces the project, with a separate coming-soon clothing page. Real sales are not open and the clothing cart is unavailable. A hosted Stripe sandbox checkout is available for testing only; no production payment processing or order backend is connected.

## Pages and features

- **Homepage (`public/index.html`)**: the project mission, conservation goals, transparency information, FAQs, and a link to the coming-soon clothing page.
- **Clothing (`public/collection.html`)**: a coming-soon notice for wildlife-inspired tees and hoodies. Product previews, collection filters, and favorites are not currently available.
- **Test checkout (`public/checkout.html`)**: a link to Stripe's hosted sandbox checkout for a $1 USD test item. No real money is collected or merchandise shipped; this does not restore the previous multi-item clothing cart.
- **Animals (`public/animals.html`)**: introductions to the 20 animals in the project plan. Some entries describe animal groups rather than individual species; the page does not provide a current conservation-status assessment.
- **Updates (`public/updates.html`)**: an empty updates page displaying “No updates yet.” Updates can be added directly to this page; the build does not require it to stay empty.
- **Staff (`public/staff.html`)**: one card per person in a continuous grid, with names as headings and role subtitles generated from `data/staff.json`. Accessible from the shared Staff navigation link on every page at `/staff.html`. It uses normal public-page metadata and sitemap inclusion. Profiles are complete HTML and remain visible without JavaScript.
- **Error page (`public/404.html`)**: a simple page with a homepage return link. It also serves as the custom missing-page template on Cloudflare Pages.

Every page must use the shared announcement banner, navigation header, footer banner, and footer social bar described below, including checkout and error pages. The shared sources live in `public/all-page-template/` and are inserted into every page by the build.

The previous collection implementation is retained in `public/script.js` and `public/store-header.js` for possible reuse when clothing previews return. No current HTML page loads either script. They contain six SVG garment concepts, collection filters, browser-local favorites, and earlier navigation and cart-unavailable behavior. Their matching collection and favorites styles remain in `public/style.css`, and `public/socials.css` retains a favorites-notification positioning rule. These remaining styles and documentation references do not mean the scripts execute on the current site.

The retained garment illustrations are concepts, not final artwork or product photography. Reusing the scripts requires restoring or adapting their expected page markup and reviewing their old navigation and checkout behavior. Current mobile navigation and theme switching use `public/header.js`; the homepage floating social bar uses `public/socials.js`. Fonts load from Google Fonts, with local font fallbacks.

## Required layout for every page

These are site-wide requirements for humans and AI assistants. Every HTML page in `public/`, including checkout and error pages, references the same three files:

- `public/all-page-template/announcement.html`: first top banner, taken from the homepage.
- `public/all-page-template/header.html`: second top banner with branding, navigation, mobile menu, and the sandbox checkout link.
- `public/all-page-template/footer.html`: bottom banner with the tagline, commitment link, and an organization-socials placeholder in normal document flow. Organization links and accessible labels are maintained in `data/socials.json`.

**Edit these shared files once, then run `node scripts/build.mjs`.** Never edit their generated copies in individual pages. The build refreshes all pages, including pages excluded from the sitemap, skips the template folder itself, and sets `aria-current="page"` on the matching header link. The templates use the homepage design; the checkout link retains its sandbox/no-real-payments label. Shared styles and mobile behavior stay in `public/header.css`, `public/header.js`, and `public/socials.css`.

Include paths below are relative to `public/`. Each page must have exactly one pair of include comments for each template, with the top two before `<main>` and the footer after `</main>`. For a new page, copy the surrounding layout from an existing maintained page, including these comments:

```html
<!-- INCLUDE all-page-template/announcement.html START -->
<!-- INCLUDE all-page-template/announcement.html END -->
<!-- INCLUDE all-page-template/header.html START -->
<!-- INCLUDE all-page-template/header.html END -->
<main><!-- Page-specific content --></main>
<!-- INCLUDE all-page-template/footer.html START -->
<!-- INCLUDE all-page-template/footer.html END -->
```

Run the build before previewing. Generated HTML stays checked in so banners and footer remain available without JavaScript or browser-side requests. Page-specific metadata and main content remain maintained directly in `public/`. Use explicit `.html` filenames for internal page links. Keep notices inside `<main>` and shared socials inside the footer. Preserve the homepage-only floating social bar and its `/socials.js` behavior; the build refreshes its accounts from the completed shared footer markup. Do not add floating socials to other pages.

Supporting pages load `/pages.css`, `/header.css`, and `/socials.css`, then `/header.js` with `defer`. The homepage loads `style.css` followed by the same shared header and footer styles. Add indexable pages to `scripts/seo-pages.json`; keep checkout and error pages out of the sitemap. The build checks include markers, section counts and order, and footer socials and the homepage-only floating exception; separately check appearance, links, and mobile menu behavior after layout changes.

## Local preview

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

## Files and structure

| Path | Purpose |
| --- | --- |
| `public/` | Maintained page content, generated shared regions, and Cloudflare Pages publish directory |
| `public/all-page-template/` | Single source for the announcement, header, and footer with socials |
| `public/index.html`, `public/collection.html`, `public/animals.html`, `public/updates.html`, `public/checkout.html`, `public/404.html` | Website pages (staff page described below) |
| `public/style.css`, `public/pages.css` | Homepage and supporting-page styling |
| `public/header.css`, `public/header.js` | Shared header/banner styling and mobile navigation for every page |
| `public/script.js`, `public/store-header.js` | Retained collection implementation for possible reuse; not loaded by current pages |
| `public/socials.css`, `public/socials.js` | Social links and their display behavior |
| `public/assets/` | Logo and social icons |
| `public/assets/staff/` | Supplied staff photos, named using stable member IDs |
| `data/staff.json` | Ordered people, roles, and profile details |
| `data/socials.json` | Ordered organization social links and accessible labels for every footer and the homepage floating bar |
| `public/robots.txt`, `public/sitemap.xml` | Crawl files generated by the SEO script |
| `scripts/seo-pages.json` | Pages, canonical paths, and modification dates used by the SEO script |
| `scripts/build.mjs` | Validates maintained pages and staff data; generates shared layout, staff profiles, and crawl files. Main build script |
| `scripts/render-staff.mjs` | Dependency-free staff validation and HTML rendering |
| `scripts/render-socials.mjs` | Shared social-link validation and rendering for staff, footer, and floating contexts |
| `functions/` | Reserved for future server-side Cloudflare Pages Functions; no backend implemented yet |
| `docs/archive/2026-11-05-project-status.html` | Older standalone status article; retained outside the published site |

Edit website files directly in `public/`; there is no separate `src/` folder or generated copy of the frontend. The exceptions are the shared layout regions sourced from `public/all-page-template/` and the staff profile region sourced from `data/staff.json`; regenerate these with the build. Keep the generated HTML checked into Git for immediate local preview. Edit shared navigation or branding in `public/all-page-template/header.html` and shared styling in `public/header.css`. Future backend handlers belong in the root-level `functions/` folder, outside `public/`.

## Maintaining staff profiles

For every staff-related task, follow this procedure. Profile content comes from `data/staff.json`; supplied photos belong in `public/assets/staff/`. Profiles are generated as complete HTML, visible without JavaScript or browser data requests.

1. Locate the person in the ordered top-level `members` array by `name` or stable `id`. Each member requires `id`, `name`, `roles`, `photo`, and `socials`. Use one record per person, even when they hold multiple roles. New IDs are based on names, such as `ahsan-mohammed`, and must be globally unique lowercase IDs using letters, numbers, and hyphens, starting with a letter. Keep the ID stable if a person's display name later changes.
2. Supply a nonempty ordered `roles` array of nonempty strings. Titles are rendered directly from JSON as a smaller `<h3>` immediately under the person's `<h2>` name. One role appears alone, two are joined with `and`, and three or more use commas and a final `, and`. Current titles are Co-founder, Artist, Logistics, Sales, Accountant, and Developer; do not infer or invent roles. There are no role sections or empty-role headings.
3. Preserve roster size, roles, and ordering unless requested. To add a supplied person, append a new member object without replacing another profile or adding filler entries, then maintain co-founders first and Ahsan Mohammed last. Display order follows the JSON array exactly; it is never randomized at build time. To remove a person, remove only their object; remove photos only if requested and unused.
4. Use only supplied names, links, and photos. `socials` is an ordered array of zero or more `{ "platform": "instagram", "url": "https://www.instagram.com/supplied-account/", "title": "Supplied member name on Instagram" }` objects. Every entry requires a supported platform, absolute HTTPS URL, and nonempty accessible title. The shared renderer escapes titles as icon image `alt` text, providing each link's accessible name. Staff links open in the same tab. Repeated platforms are supported and array order is preserved; legacy URL strings and unknown platforms fail validation. Use `socials: []` when no links are supplied; no filler icons or social container are rendered.
5. Use one supplied photo per person, preferably an optimized square 600 by 600 WebP. Name it after the stable person ID, such as `ahsan-mohammed.webp`, and set `photo` to `/assets/staff/ahsan-mohammed.webp`. JPG, JPEG, PNG, WebP, and AVIF are supported, with letters, numbers, underscores, and hyphens in filenames. Never invent or download portraits. When no photo is supplied, set `photo` to `/assets/staff/no_pfp_available.jpg`, the shared default profile image; do not use `null`. Supplied images have descriptive alt text, explicit dimensions, square cropping, and lazy loading. Legacy role-number assets remain available, but supplied portraits use person-based filenames; the shared default image is the exception.
6. Run `node scripts/build.mjs` before previewing or handing off a staff change. Never manually edit between `<!-- STAFF PROFILES START -->` and `<!-- STAFF PROFILES END -->` in `public/staff.html`. The heading, styles, and metadata remain maintained directly in that file; shared layout comes from `public/all-page-template/`. Keep regenerated HTML with the data and requested assets.
7. When public staff content changes, set the staff entry's `updated` date in `scripts/seo-pages.json` to the content modification date, then rebuild the sitemap. Internal refactors that preserve public content do not require a date change.
8. Review the diff and preview desktop, tablet, and mobile grids, subtitle wrapping, keyboard focus, the shared mobile menu, and profiles with JavaScript disabled. Preserve the shared announcement, navigation, footer, footer socials, and Staff navigation link. The build validates layout structure; visual checks remain separate.

Copyable member object (replace the example with a supplied person's details and actual roles):

```json
{
  "id": "person-name",
  "name": "Supplied person name",
  "roles": ["Artist"],
  "photo": "/assets/staff/no_pfp_available.jpg",
  "socials": []
}
```

The one-time migration consolidated repeated role entries, combined each person's roles in their original order, and deduplicated social URLs while retaining the first supplied title. Future edits maintain each person directly; no runtime merging is performed.

The build validates the complete roster and generation markers before writing any generated output. Correct source data and rerun the build on failure:

- **Malformed JSON or missing fields:** supply the required top-level `members` array and member fields. Roles must be a nonempty array of nonempty strings. Use double quotes, no comments, and no trailing commas.
- **Duplicate or invalid IDs:** keep IDs unique and stable. Assign a new ID only to a new person or to correct an accidental copy.
- **Invalid social entries:** supply exactly `platform`, `url`, and `title` using supported platforms, supplied HTTPS URLs, and nonempty titles. Use an empty array for no links.
- **Missing or invalid photos:** correct the path or restore the supplied asset. Files must exist and resolve within `/assets/staff/`, including through symlinks. When no photo is supplied, use `/assets/staff/no_pfp_available.jpg`.
- **Generation-marker errors:** restore exactly one start comment and one end comment in the correct order around the profile grid from a known-good Git version. Preserve surrounding maintained content and regenerate; do not hand-edit profiles.

Run renderer/build regression checks after changing renderers or validation:

```sh
node --test scripts/render-socials.test.mjs scripts/render-staff.test.mjs scripts/render-layout.test.mjs
```

## Maintaining shared social links

**Tip:** Staff, footer, and homepage floating socials use one standardized link template from `scripts/render-socials.mjs`. Every anchor gets `.social-link` for shared sizing and icon styling in `public/socials.css`; container selectors handle spacing, hover, and focus appearance. Reuse this renderer when adding social links, then regenerate with `node scripts/build.mjs`.

Edit organization accounts once in `data/socials.json`, an ordered array of the same `{ platform, url, title }` objects used by staff. Preserve supplied titles, including the new-tab notice. Each title becomes HTML-escaped icon image `alt` text and supplies the link accessible name; social anchors have no redundant `aria-label`. Organization links open in a new tab with `rel="noopener noreferrer"`; staff links open in the same tab. An empty array renders no anchors. Links are generated as complete HTML without browser-side JSON fetching.

Keep footer structure in `public/all-page-template/footer.html` and exactly one `<!-- ORGANIZATION SOCIALS -->` placeholder inside its existing social container. The build renders organization links into that placeholder and reuses the completed footer social markup for the homepage-only floating bar. Never edit generated page includes or add floating socials to supporting pages. Shared 44 by 44 link areas and 28 by 28 icons are styled in `public/socials.css`; context selectors retain spacing, hover, and focus behavior.

Supported platforms are `discord`, `github`, `instagram`, `linkedin`, `tiktok`, `tumblr`, and `youtube`. To support another platform, add it to the single `supportedPlatforms` list in `scripts/render-socials.mjs`, supply its SVG in `public/assets/social-logos/`, and update the renderer tests and this list. The build verifies each referenced SVG under its configured public assets directory. It does not infer platforms from URL hostnames.

Run `node scripts/build.mjs` and commit all regenerated HTML after changing either social data source, templates, or renderers. Validation finishes before any generated pages or crawl files are written. Internal refactors that preserve public content retain sitemap modification dates. Preview desktop/mobile layout, keyboard focus, homepage floating visibility, and pages with JavaScript disabled separately from the automated regression checks.

## Build and hosting

The site runs as static files and needs no server-side Node.js runtime. **Node.js is used by the deployment build script**, which uses only built-in modules. There is no package manifest, npm dependency installation, or framework required.

Run from the repository root:

```sh
node scripts/build.mjs
```

This is the single build command for the entire site: it runs the layout, social-link, and staff renderers and regenerates the sitemap and robots file. You do not need to run the `render-*.mjs` modules separately. Modification dates remain maintained in `scripts/seo-pages.json`; the build uses those dates rather than changing them on every run.

The script:

1. Renders the shared layout into every HTML page in `public/`, validating include markers before writing. Validates page paths, URLs, and dates in `scripts/seo-pages.json` and reads the corresponding pages in `public/`.
2. Checks canonical metadata, homepage discovery content/navigation, the 20 animal cards, Updates page metadata and shared layout, and the Staff page.
3. Validates the complete staff data, photo paths, and generation markers, then renders only the marked profile region of `public/staff.html`.
4. Generates `public/sitemap.xml` and `public/robots.txt` using `https://projectsuricate.studio`.

**`public/` contains the maintained website.** The script never deletes it or copies frontend files. Only the marked shared layout regions, marked staff profile region, and the two crawl files are generated; the rest of the frontend is edited directly. The error page is published but is not included in the sitemap. Update the page manifest when adding a public page or changing its modification date.

For a Cloudflare Pages deployment using this build, use:

| Setting | Value |
| --- | --- |
| Framework preset | None |
| Build command | `node scripts/build.mjs` |
| Build output directory | `public` |
| Project root | Repository root |

No application secrets or environment variables are required for the current static site. Deployment settings are managed outside this repository. Building locally does not publish the website.

Canonical URLs, social metadata, structured data, and crawl files use the production domain, https://projectsuricate.studio. If the domain changes, update HTML metadata in `public/` and the `base` value in `scripts/build.mjs`, then regenerate the crawl files. Cart destinations currently use the local `/404.html` path.

## Content and launch status

The conservation pledge is **50% of net profit**, not half of revenue or the purchase price. The planned donation goal is **$10,000**: $3,000 for Rainforest Trust, $3,000 for Center for Biological Diversity, $2,000 for Wild Ones, and $2,000 for Conserve Wildlife Foundation of New Jersey. These are planned recipients, not claimed partners or endorsements. No verified sales or donation totals are presented, and financial reports and receipts are not yet published.

## Before selling
Replace concept artwork with approved product photography and original print designs. Add verified product specifications, prices, inventory, fulfillment, contact information, privacy/return/shipping policies, and a real checkout integration. Test the complete purchase flow before enabling sales. Publish financial reports and donation receipts when ready. Confirm all public commitments and intended recipient names before launch.

## Document interpretation
Source: Project-Suricate.pdf and Project_Suricate_Logo.jpg supplied by the user.
The document commits 50% of net profit to conservation and gives planned recipient goals of $3,000, $3,000, $2,000, and $2,000. It inconsistently calls financial reporting weekly and every two weeks, so this site labels the schedule as being finalized. No actual donations, sales, memberships, charitable status, or endorsements are asserted. Internal team rosters and sales quotas are intentionally omitted from the public site. The six garments in the retained collection code are illustrative concepts created for this website from species listed in the plan, not final supplied products or currently displayed merchandise.
