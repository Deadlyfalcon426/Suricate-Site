import { renderLayout, layoutParts, layoutStart, layoutEnd } from '../../scripts/render-layout.mjs';

/**
 * Wrap page content in the shared layout and homepage social placeholder.
 * @param {string} main
 * @param {{ path: string }} page
 * @param {Object<string, string>} templates
 * @returns {string}
 */
export function layout(main, page, templates) {
  /**
   * Create an empty shared-layout include region.
   * @param {string} part
   * @returns {string}
   */
  const include = part => `${layoutStart(part)}\n${layoutEnd(part)}`;
  return renderLayout(`${include(layoutParts[0])}
${include(layoutParts[1])}
${main}
${include(layoutParts[2])}
${page.path === 'index.html' ? '<div class="social-links social-links--floating" data-floating-socials hidden></div>' : ''}`,
  page.path, templates);
}
