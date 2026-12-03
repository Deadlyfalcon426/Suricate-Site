const themeRoot = document.documentElement;
const themeStorageKey = 'suricate-theme';
const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
let chosenTheme = null;
try {
  const stored = localStorage.getItem(themeStorageKey);
  if (stored === 'dark' || stored === 'light') chosenTheme = stored;
} catch {}
const themeStyles = document.createElement('link');
themeStyles.rel = 'stylesheet';
themeStyles.href = '/theme.css?v=20261112';
document.head.append(themeStyles);
const themeButton = document.createElement('button');
themeButton.type = 'button';
themeButton.className = 'theme-toggle';
themeButton.style.cssText =
  'width:44px;height:44px;min-width:44px;min-height:44px;padding:10px;border-radius:50%;background:#f5f4ec;flex-shrink:0';
const themeIcon = document.createElement('img');
themeIcon.alt = '';
themeIcon.width = 24;
themeIcon.height = 24;
themeIcon.setAttribute('aria-hidden', 'true');
themeIcon.style.cssText =
  'display:block;width:24px;height:24px;object-fit:contain;pointer-events:none';
themeButton.append(themeIcon);
/**
 * Update the page theme, toggle icon, and theme-color metadata.
 * @param {string} theme
 * @returns {void}
 */
function applyTheme(theme) {
  themeRoot.dataset.theme = theme;
  const dark = theme === 'dark';
  themeIcon.src = dark ? '/assets/icons/icons8-sun.svg' : '/assets/icons/icons8-moon.svg';
  themeButton.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
  themeButton.title = dark ? 'Switch to light mode' : 'Switch to dark mode';
  const themeColor = document.querySelector('meta[name="theme-color"]');
  if (themeColor) themeColor.content = dark ? '#101a15' : '#123b2c';
}
applyTheme(chosenTheme || (systemTheme.matches ? 'dark' : 'light'));
const siteHeader = document.querySelector('body > header');
if (siteHeader) {
  const checkout = siteHeader.querySelector('a.bag-button');
  if (checkout) {
    const actions = document.createElement('div');
    actions.className = 'header-actions';
    checkout.before(actions);
    actions.append(checkout, themeButton);
    const actionStyles = document.createElement('style');
    actionStyles.textContent =
      'header .header-actions{display:flex;align-items:center;gap:8px;flex-wrap:nowrap;flex-shrink:0;max-width:100%}header .header-actions>a,header .header-actions>button{white-space:nowrap;margin:0}@media(max-width:650px){header .header-actions{margin-left:auto;gap:8px}}';
    document.head.append(actionStyles);
  } else {
    siteHeader.append(themeButton);
  }
}
themeButton.addEventListener('click', () => {
  chosenTheme = themeRoot.dataset.theme === 'dark' ? 'light' : 'dark';
  try {
    localStorage.setItem(themeStorageKey, chosenTheme);
  } catch {}
  applyTheme(chosenTheme);
});
/**
 * Apply system theme changes when no stored theme is selected.
 * @param {MediaQueryListEvent} event
 * @returns {void}
 */
function syncSystemTheme(event) {
  if (!chosenTheme) applyTheme(event.matches ? 'dark' : 'light');
}
if (systemTheme.addEventListener) systemTheme.addEventListener('change', syncSystemTheme);
else if (systemTheme.addListener) systemTheme.addListener(syncSystemTheme);
window.addEventListener('storage', event => {
  if (event.key !== themeStorageKey && event.key !== null) return;
  chosenTheme = event.newValue === 'dark' || event.newValue === 'light' ? event.newValue : null;
  applyTheme(chosenTheme || (systemTheme.matches ? 'dark' : 'light'));
});

const menu = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#navigation');

for (const link of document.querySelectorAll('a[href]')) {
  const href = link.getAttribute('href');
  if (
    ['#collection', 'index.html#collection', '/#collection', '/index.html#collection'].includes(
      href
    )
  ) {
    link.setAttribute('href', '/collection.html');
    if (navigation?.contains(link)) link.textContent = 'Clothing';
  }
}

if (menu && navigation) {
  /**
   * Close mobile navigation and reset its expanded state.
   * @returns {void}
   */
  function closeMenu() {
    menu.setAttribute('aria-expanded', 'false');
    navigation.classList.remove('open');
  }
  menu.addEventListener('click', () => {
    const open = menu.getAttribute('aria-expanded') !== 'true';
    menu.setAttribute('aria-expanded', String(open));
    navigation.classList.toggle('open', open);
  });
  navigation.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
      closeMenu();
      menu.focus();
    }
  });
}
