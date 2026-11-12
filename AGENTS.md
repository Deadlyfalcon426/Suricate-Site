# Project Suricate instructions

Before creating or editing a website page, read and follow [Required layout for every page](README.md#required-layout-for-every-page) in the README. Apply it automatically without waiting for the user to repeat the requirement.

- Every page, including checkout and error pages, must have the shared announcement banner and navigation header at the top, plus the shared footer banner and social bar at the bottom.
- Use `public/checkout.html` as the reference for the surrounding layout. Reuse its banner/header/footer markup and shared CSS/JS. Adjust page-specific metadata, main content, and `aria-current` appropriately.
- Keep Discord, Instagram, and TikTok inside the footer in normal document flow. Do not introduce floating socials or invent replacement banners. Keep page-specific notices inside `<main>`.
- Use explicit `.html` filenames for internal page links so local preview navigation works.
- If intentionally changing shared layout or social accounts, update all maintained pages together. Verify the shared layout separately from `node scripts/build-seo.mjs`, which does not enforce it.

Edit the maintained frontend directly in `public/`; there is no separate source/build copy. Keep changes within the user's requested scope.
