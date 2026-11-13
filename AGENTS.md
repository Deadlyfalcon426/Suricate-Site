# Project Suricate instructions

Before creating or editing a website page, read and follow [Required layout for every page](README.md#required-layout-for-every-page) in the README. Apply it automatically without waiting for the user to repeat the requirement.

- Every page, including checkout and error pages, must have the shared announcement banner and navigation header at the top, plus the shared footer banner and social bar at the bottom.
- The homepage-derived shared layout sources are in `public/all-page-template/`. Edit those templates, never the generated include regions in individual pages. Preserve the include comments and run `node scripts/build-seo.mjs` to refresh every page and its `aria-current`. Reuse shared CSS/JS.
- Keep Discord, Instagram, and TikTok inside the footer in normal document flow. Preserve the existing homepage-only floating social bar and `socials.js` behavior; its accounts come from the shared footer during the build. Do not add floating socials to other pages or invent replacement banners. Keep page-specific notices inside `<main>`.
- Use explicit `.html` filenames for internal page links so local preview navigation works.
- Change shared layout or social accounts once in `public/all-page-template/`, then rebuild all pages. The build validates layout structure; verify appearance and mobile behavior separately.

For every staff-related task, read and follow [Maintaining staff profiles](README.md#maintaining-staff-profiles). Edit `data/staff.json` and supplied photos in `public/assets/staff/`, then run the existing build; never manually edit the generated profile region in `public/staff.html`. Keep stable IDs and preserve role placement and roster size unless explicitly requested. Add requested staff by appending a new member object to the appropriate role's `members` array, never by replacing another profile or creating filler entries. Use `socials` as an ordered array of zero or more supplied HTTPS URLs and keep empty roles with `members: []` visible.

Edit the maintained frontend directly in `public/`; there is no separate source/build copy. The shared include regions and generated staff profile region described above are the exceptions. Keep changes within the user's requested scope.
