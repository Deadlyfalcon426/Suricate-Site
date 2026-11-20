import { renderLayout, layoutParts, layoutStart, layoutEnd } from '../../scripts/render-layout.mjs';

export function layout(main, page, templates) {
  const include = part => `${layoutStart(part)}\n${layoutEnd(part)}`;
  return renderLayout(`${include(layoutParts[0])}
${include(layoutParts[1])}
${main}
${include(layoutParts[2])}
${page.path === 'index.html' ? '<div class="social-links social-links--floating" data-floating-socials hidden></div>' : ''}`,
  page.path, templates);
}
