import { readFile, realpath, stat } from 'node:fs/promises';
import { isAbsolute, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

import { escapeHtml, renderSocials } from './render-socials.mjs';

export const STAFF_START = '<!-- STAFF PROFILES START -->';
export const STAFF_END = '<!-- STAFF PROFILES END -->';
const root = fileURLToPath(new URL('../', import.meta.url));

/**
 * Throw a staff validation error when the condition is falsy.
 * @param {*} condition
 * @param {string} message
 * @returns {void}
 */
function requireValue(condition, message) {
  if (!condition) throw new Error('Staff: ' + message);
}

/**
 * Require a nonempty staff text field.
 * @param {*} value
 * @param {string} label
 * @returns {void}
 */
function text(value, label) {
  requireValue(
    typeof value === 'string' && value.trim().length > 0,
    label + ' must be a nonempty string.'
  );
}

/**
 * Require a stable lowercase staff ID.
 * @param {*} value
 * @param {string} label
 * @returns {void}
 */
function id(value, label) {
  requireValue(
    typeof value === 'string' && /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(value),
    label + ' must be a lowercase ID using letters, numbers, and hyphens.'
  );
}

/**
 * Check whether a resolved file path is strictly inside a directory.
 * @param {string} directory
 * @param {string} file
 * @returns {boolean}
 */
function within(directory, file) {
  const path = relative(directory, file);
  return path !== '' && path !== '..' && !path.startsWith('..' + sep) && !isAbsolute(path);
}

// Return complete profile markup without reading or writing generated output.
/**
 * Validate staff data, ordering, and assets, then return profile markup.
 * @param {Object} [options]
 * @param {string} [options.dataPath] - Defaults to maintained staff data.
 * @param {string} [options.orderPath] - Defaults to maintained staff order.
 * @param {string} [options.publicPath] - Asset root; defaults to src/static.
 * @returns {Promise<string>}
 */
export async function renderStaff({
  dataPath = resolve(root, 'data/staff.json'),
  orderPath = resolve(root, 'data/staff-order.json'),
  publicPath = resolve(root, 'src/static')
} = {}) {
  let data;
  try {
    data = JSON.parse(await readFile(dataPath, 'utf8'));
  } catch (error) {
    throw new Error('Staff: cannot read valid JSON from ' + dataPath + ': ' + error.message);
  }
  requireValue(data && typeof data === 'object' && !Array.isArray(data), 'staff data must be an object keyed by staff ID.');
  let order;
  try {
    order = JSON.parse(await readFile(orderPath, 'utf8'));
  } catch (error) {
    throw new Error('Staff: cannot read valid JSON from ' + orderPath + ': ' + error.message);
  }
  requireValue(Array.isArray(order), 'staff order must be an array of staff IDs.');
  const orderedIds = new Set();
  for (const memberId of order) {
    id(memberId, 'staff order ID');
    requireValue(Object.hasOwn(data, memberId), 'unknown staff order ID: ' + memberId);
    requireValue(!orderedIds.has(memberId), 'duplicate staff order ID: ' + memberId);
    orderedIds.add(memberId);
  }
  for (const memberId of Object.keys(data)) {
    id(memberId, 'member ID');
    requireValue(orderedIds.has(memberId), 'staff order is missing ID: ' + memberId);
  }
  const socialMarkup = new Map();
  for (const [memberId, member] of Object.entries(data)) {
    const field = 'staff[' + memberId + ']';
    requireValue(member && typeof member === 'object' && !Array.isArray(member), field + ' must be an object.');
    requireValue(!Object.hasOwn(member, 'id'), field + ' must use its object key as the ID; remove the id field.');
    text(member.name, field + '.name');
    requireValue(Array.isArray(member.roles) && member.roles.length > 0, field + '.roles must be a nonempty array.');
    for (const [roleIndex, role] of member.roles.entries()) {
      text(role, field + '.roles[' + roleIndex + ']');
    }
    requireValue(Array.isArray(member.socials), field + '.socials must be an array.');
    socialMarkup.set(memberId, await renderSocials(member.socials, { publicPath, label: field + '.socials' }));
    requireValue(
      typeof member.photo === 'string' &&
        /^\/assets\/staff\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.(?:jpe?g|png|webp|avif)$/i.test(
          member.photo
        ),
      field + '.photo must be a JPG/JPEG/PNG/WebP/AVIF path inside /assets/staff/.'
    );
    try {
      const directory = await realpath(resolve(publicPath, 'assets/staff'));
      const file = await realpath(resolve(publicPath, '.' + member.photo));
      requireValue(
        within(directory, file) && (await stat(file)).isFile(),
        field + '.photo must be a file confined to /assets/staff/.'
      );
    } catch (error) {
      throw new Error(
        'Staff: ' +
          field +
          '.photo (' +
          member.photo +
          ') is missing or outside the staff assets folder: ' +
          error.message
      );
    }
  }

  const profiles = `  <div class="staff-grid">
${order
  .map(memberId => {
    const member = data[memberId];
    return `      <article class="staff-card" aria-labelledby="${escapeHtml(memberId)}-name">
        <img class="staff-photo" src="${escapeHtml(member.photo)}" alt="Portrait of ${escapeHtml(member.name)}" width="600" height="600" loading="lazy">
        <h2 class="staff-name" id="${escapeHtml(memberId)}-name">${escapeHtml(member.name)}</h2>
        <h3 class="staff-roles">${escapeHtml(formatRoles(member.roles))}</h3>${
          member.socials.length
            ? `
        <div class="staff-socials">
          ${socialMarkup.get(memberId).replace(/\n/g, '\n          ')}
        </div>`
            : ''
        }
      </article>`;
  })
  .join('\n')}
  </div>`;
  return profiles;
}

/**
 * Join ordered role names into a readable list.
 * @param {string[]} roles
 * @returns {string}
 */
function formatRoles(roles) {
  if (roles.length === 1) return roles[0];
  if (roles.length === 2) return roles.join(' and ');
  return roles.slice(0, -1).join(', ') + ', and ' + roles.at(-1);
}
