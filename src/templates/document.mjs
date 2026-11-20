import { escapeHtml as e } from '../../scripts/render-socials.mjs';

export function document({ site, page, body }) {
  const meta = Object.entries(page.meta).map(([name, value]) => {
    if (value?.pageTitle) value = page.title;
    if (['og:url', 'og:image', 'twitter:image'].includes(name)) value = site.origin + value;
    return `    <meta ${name.startsWith('og:') ? 'property' : 'name'}="${e(name)}" content="${e(value)}">`;
  }).join('\n');
  const scripts = location => page.scripts.filter(script => script.location === location)
    .map(script => `    <script src="${e(script.src)}" defer></script>`).join('\n');
  const schema = page.key === 'home' ? `    <script type="application/ld+json">
${JSON.stringify(site.structuredData, null, 2).replaceAll('{origin}', site.origin).replaceAll('<', '\\u003c')}
    </script>` : '';
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
${meta}
${(page.verifications || []).map(value => `    <meta name="google-site-verification" content="${e(value)}">`).join('\n')}
    <title>${e(page.title)}</title>
${page.canonical ? `    <link rel="canonical" href="${e(site.origin + page.url)}">` : ''}
    <link rel="icon" href="${e(page.icon)}">
${page.styles.map(path => `    <link rel="stylesheet" href="${e(path)}">`).join('\n')}
${schema}
${scripts('head')}
  </head>
  <body>
${body}
${scripts('body')}
  </body>
</html>
`;
}
