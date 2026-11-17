import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { renderSocials } from './render-socials.mjs';

export const layoutParts = ['announcement', 'header', 'footer'];
export const layoutStart = part => `<!-- INCLUDE all-page-template/${part}.html START -->`;
export const layoutEnd = part => `<!-- INCLUDE all-page-template/${part}.html END -->`;

export async function loadLayoutTemplates(
  directory = new URL('../public/all-page-template/', import.meta.url),
  {
    dataPath = new URL('../data/socials.json', import.meta.url),
    publicPath
  } = {}
) {
  const templates = Object.fromEntries(
    await Promise.all(
      layoutParts.map(async part => {
        const html = (await readFile(new URL(`${part}.html`, directory), 'utf8')).trim();
        assert(html.length > 0, `Shared layout: ${part}.html is empty.`);
        assert(
          !html.includes('aria-current='),
          'Shared layout: current-page markers are generated, not template content.'
        );
        return [part, html];
      })
    )
  );
  const placeholder = '<!-- ORGANIZATION SOCIALS -->';
  assert(templates.footer.split(placeholder).length === 2,
    'Shared layout: footer needs exactly one organization socials placeholder.');
  let links;
  try {
    links = JSON.parse(await readFile(dataPath, 'utf8'));
  } catch (error) {
    throw new Error('Social links: cannot read valid JSON from organization data: ' + error.message);
  }
  const markup = await renderSocials(links, { publicPath, newTab: true, label: 'organization socials' });
  templates.footer = templates.footer.replace(placeholder, () => markup.replace(/\n/g, '\n    '));
  return templates;
}

export async function findHtmlPages(directory, prefix = '') {
  const pages = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = prefix + entry.name;
    // Shared HTML fragments are sources, not full pages to render.
    if (path === 'all-page-template') continue;
    if (entry.isDirectory())
      pages.push(...(await findHtmlPages(new URL(entry.name + '/', directory), path + '/')));
    else if (entry.isFile() && entry.name.endsWith('.html')) pages.push(path);
  }
  return pages.sort();
}

export function renderLayout(html, pagePath, templates) {
  for (const part of layoutParts) {
    const start = layoutStart(part);
    const end = layoutEnd(part);
    assert(
      html.split(start).length === 2 && html.split(end).length === 2,
      `Shared layout: ${pagePath} must contain exactly one ${start} and ${end}.`
    );
    const from = html.indexOf(start) + start.length;
    const to = html.indexOf(end);
    assert(to > from, `Shared layout: ${pagePath} has reversed ${part} markers.`);
    let content = templates[part];
    if (part === 'header') {
      content = content.replace(/<a\b[^>]*>/g, tag =>
        tag.includes(`href="/${pagePath}"`) ? tag.replace(/>$/, ' aria-current="page">') : tag
      );
    }
    html = html.slice(0, from) + '\n' + content + '\n' + html.slice(to);
  }
  assert(
    (html.match(/class="announcement"/g) || []).length === 1,
    `Shared layout: ${pagePath} needs one announcement.`
  );
  assert(
    (html.match(/<header\b/g) || []).length === 1,
    `Shared layout: ${pagePath} needs one header.`
  );
  assert(
    (html.match(/<footer\b/g) || []).length === 1,
    `Shared layout: ${pagePath} needs one footer.`
  );
  assert(
    (html.match(/data-footer-socials/g) || []).length === 1,
    `Shared layout: ${pagePath} needs one footer social bar.`
  );
  if (pagePath === 'index.html') {
    // Preserve the homepage-only floating behavior, sourcing its accounts from the shared footer.
    const socials = templates.footer.match(
      /<div class="social-links"[^>]*data-footer-socials[\s\S]*?<\/div>/
    )?.[0];
    assert(socials, 'Shared layout: footer template needs its social bar.');
    assert(
      (html.match(/data-floating-socials/g) || []).length === 1,
      'Shared layout: index.html needs its homepage-only floating social bar.'
    );
    html = html.replace(/<div class="social-links social-links--floating"[\s\S]*?<\/div>/, () =>
      socials
        .replace('class="social-links"', 'class="social-links social-links--floating"')
        .replace('data-footer-socials', 'data-floating-socials hidden')
    );
  } else {
    assert(
      !/data-floating-socials|social-links--floating/.test(html),
      `Shared layout: ${pagePath} needs footer-only socials.`
    );
  }
  assert(
    html.indexOf(layoutEnd('announcement')) < html.indexOf(layoutStart('header')) &&
      html.indexOf(layoutEnd('header')) < html.indexOf('<main') &&
      html.indexOf('</main>') < html.indexOf(layoutStart('footer')),
    `Shared layout: ${pagePath} must place main content between header and footer.`
  );
  return html;
}
