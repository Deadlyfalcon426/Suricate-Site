import { readFile, realpath, stat } from 'node:fs/promises';
import { isAbsolute, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const STAFF_START = '<!-- STAFF PROFILES START -->';
export const STAFF_END = '<!-- STAFF PROFILES END -->';
const root = fileURLToPath(new URL('../', import.meta.url));

function requireValue(condition, message) {
  if (!condition) throw new Error('Staff: ' + message);
}

function escapeHtml(value) {
  return value.replace(
    /[&<>"']/g,
    character =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
      })[character]
  );
}

function text(value, label) {
  requireValue(
    typeof value === 'string' && value.trim().length > 0,
    label + ' must be a nonempty string.'
  );
}

function id(value, seen, label) {
  requireValue(
    typeof value === 'string' && /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(value),
    label + ' must be a lowercase ID using letters, numbers, and hyphens.'
  );
  requireValue(!seen.has(value), 'duplicate ' + label + ': ' + value);
  seen.add(value);
}

function social(value, label) {
  let url;
  try {
    url = new URL(value);
  } catch {
    /* Report the field below. */
  }
  requireValue(
    typeof value === 'string' &&
      value === value.trim() &&
      /^https:\/\//i.test(value) &&
      url?.protocol === 'https:' &&
      Boolean(url.hostname) &&
      !/[\u0000-\u0020\u007f]/.test(value),
    label + ' must be an HTTPS URL.'
  );
}

function within(directory, file) {
  const path = relative(directory, file);
  return path !== '' && path !== '..' && !path.startsWith('..' + sep) && !isAbsolute(path);
}

function renderSocial(url, name, slot) {
  const hostname = new URL(url).hostname.toLowerCase();
  const platforms = [
    ['github', 'GitHub', ['github.com']],
    ['instagram', 'Instagram', ['instagram.com']],
    ['linkedin', 'LinkedIn', ['linkedin.com']],
    ['discord', 'Discord', ['discord.com', 'discord.gg']],
    ['tiktok', 'TikTok', ['tiktok.com']],
    ['youtube', 'YouTube', ['youtube.com', 'youtu.be']],
    ['tumblr', 'Tumblr', ['tumblr.com']]
  ];
  const platform = platforms.find(([, , domains]) =>
    domains.some(domain => hostname === domain || hostname.endsWith('.' + domain))
  );
  const icon = platform ? `/assets/social-logos/${platform[0]}.svg` : '/assets/logo.jpg';
  const label = platform ? `${name} on ${platform[1]}` : `${name}: Social ${slot}`;
  return `<a href="${escapeHtml(url)}" aria-label="${escapeHtml(label)}"><img src="${icon}" alt="" width="28" height="28"></a>`;
}

// Prepare the entire page without writing; the build writes only after validation succeeds.
export async function renderStaff({
  dataPath = resolve(root, 'data/staff.json'),
  pagePath = resolve(root, 'public/staff.html'),
  publicPath = resolve(root, 'public')
} = {}) {
  const original = await readFile(pagePath, 'utf8');
  requireValue(
    original.split(STAFF_START).length === 2 && original.split(STAFF_END).length === 2,
    'staff.html must contain exactly one STAFF PROFILES START and one STAFF PROFILES END comment. Restore the markers from Git.'
  );
  const start = original.indexOf(STAFF_START) + STAFF_START.length;
  const end = original.indexOf(STAFF_END);
  requireValue(end > start, 'generation markers are reversed. Restore the markers from Git.');

  let data;
  try {
    data = JSON.parse(await readFile(dataPath, 'utf8'));
  } catch (error) {
    throw new Error('Staff: cannot read valid JSON from ' + dataPath + ': ' + error.message);
  }
  requireValue(data && Array.isArray(data.sections), 'sections must be an ordered array.');
  const sectionIds = new Set();
  const memberIds = new Set();
  for (const [sectionIndex, section] of data.sections.entries()) {
    const label = 'sections[' + sectionIndex + ']';
    requireValue(section && typeof section === 'object', label + ' must be an object.');
    id(section.id, sectionIds, 'section ID');
    text(section.title, label + '.title');
    requireValue(Array.isArray(section.members), label + '.members must be an array.');
    for (const [memberIndex, member] of section.members.entries()) {
      const field = label + '.members[' + memberIndex + ']';
      requireValue(member && typeof member === 'object', field + ' must be an object.');
      id(member.id, memberIds, 'member ID');
      text(member.name, field + '.name');
      requireValue(Array.isArray(member.socials), field + '.socials must be an array.');
      member.socials.forEach((url, index) => social(url, field + '.socials[' + index + ']'));
      if (member.photo === null) continue;
      requireValue(
        typeof member.photo === 'string' &&
          /^\/assets\/staff\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.(?:jpe?g|png|webp|avif)$/i.test(
            member.photo
          ),
        field + '.photo must be null or a JPG/JPEG/PNG/WebP/AVIF path inside /assets/staff/.'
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
  }

  const sections = data.sections
    .map(
      section => `  <section class="staff-section" aria-labelledby="${escapeHtml(section.id)}-title">
    <h2 id="${escapeHtml(section.id)}-title">${escapeHtml(section.title)}</h2>
    <div class="staff-grid">
${section.members
  .map(
    member => `      <article class="staff-card" aria-labelledby="${escapeHtml(member.id)}-name">
        ${member.photo === null ? '<div class="staff-photo">Photo coming soon</div>' : `<img class="staff-photo" src="${escapeHtml(member.photo)}" alt="Portrait of ${escapeHtml(member.name)}" width="600" height="600" loading="lazy">`}
        <h3 class="staff-name" id="${escapeHtml(member.id)}-name">${escapeHtml(member.name)}</h3>${
          member.socials.length
            ? `
        <div class="staff-socials">
          ${member.socials.map((url, index) => renderSocial(url, member.name, index + 1)).join('\n          ')}
        </div>`
            : ''
        }
      </article>`
  )
  .join('\n')}
    </div>
  </section>`
    )
    .join('\n');
  const newline = original.includes('\r\n') ? '\r\n' : '\n';
  return (
    original.slice(0, start) +
    newline +
    sections.replace(/\n/g, newline) +
    newline +
    '  ' +
    original.slice(end)
  );
}
