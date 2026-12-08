(() => {
  const themeRoot = document.documentElement;
  const themeStorageKey = 'suricate-theme';
  const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
  /** @type {string|null} */
  let chosenTheme = null;
  try {
    const stored = localStorage.getItem(themeStorageKey);
    if (stored === 'dark' || stored === 'light') chosenTheme = stored;
  } catch {}
  const themeStyles = document.createElement('link');
  themeStyles.rel = 'stylesheet';
  themeStyles.href = '/theme.css?v=20261208';
  document.head.append(themeStyles);
  const themeButton = document.querySelector('button.theme-toggle');
  const themeIcon = themeButton?.querySelector('img');
  if (!(themeButton instanceof HTMLButtonElement) || !(themeIcon instanceof HTMLImageElement)) return;
  const themeLabel = themeButton.querySelector('span');
  /**
   * Update the page theme, toggle icon, and theme-color metadata.
   * @param {string} theme
   * @returns {void}
   */
  const applyTheme = (theme) => {
    themeRoot.dataset.theme = theme;
    const dark = theme === 'dark';
    themeIcon.src = dark ? '/assets/icons/icons8-sun.svg' : '/assets/icons/icons8-moon.svg';
    themeButton.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
    themeButton.title = dark ? 'Switch to light mode' : 'Switch to dark mode';
    if (themeLabel) themeLabel.textContent = dark ? 'Light mode' : 'Dark mode';
    const themeColor = document.querySelector('meta[name="theme-color"]');
    if (themeColor instanceof HTMLMetaElement) themeColor.content = dark ? '#101a15' : '#123b2c';
  };
  applyTheme(chosenTheme || (systemTheme.matches ? 'dark' : 'light'));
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

  const mobileToggle = document.querySelector('.menu-toggle');
  const siteNavigation = document.querySelector('#navigation');
  const accountToggle = document.querySelector('.account-toggle');
  const accountOptions = document.querySelector('#account-options');
  const accountMenu = document.querySelector('.account-menu');
  if (!(mobileToggle instanceof HTMLButtonElement) || !(siteNavigation instanceof HTMLElement) ||
      !(accountToggle instanceof HTMLButtonElement) || !(accountOptions instanceof HTMLElement) || !accountMenu) return;
  accountToggle.hidden = false;
  /** @returns {void} */
  const closeNavigation = () => {
    mobileToggle.setAttribute('aria-expanded', 'false');
    siteNavigation.classList.remove('open');
  };
  /** @returns {void} */
  const closeAccount = () => {
    accountToggle.setAttribute('aria-expanded', 'false');
    accountOptions.hidden = true;
  };
  mobileToggle.addEventListener('click', () => {
    const open = mobileToggle.getAttribute('aria-expanded') !== 'true';
    closeAccount();
    mobileToggle.setAttribute('aria-expanded', String(open));
    siteNavigation.classList.toggle('open', open);
  });
  accountToggle.addEventListener('click', () => {
    const open = accountToggle.getAttribute('aria-expanded') !== 'true';
    closeNavigation();
    accountToggle.setAttribute('aria-expanded', String(open));
    accountOptions.hidden = !open;
  });
  siteNavigation.querySelectorAll('a').forEach(link => link.addEventListener('click', closeNavigation));
  document.addEventListener('click', event => {
    if (event.target instanceof Node && !accountMenu.contains(event.target)) closeAccount();
  });
  accountMenu.addEventListener('focusout', event => {
    if (!(event instanceof FocusEvent) || !(event.relatedTarget instanceof Node) || !accountMenu.contains(event.relatedTarget)) closeAccount();
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    if (accountToggle.getAttribute('aria-expanded') === 'true') {
      closeAccount();
      accountToggle.focus();
    } else if (mobileToggle.getAttribute('aria-expanded') === 'true') {
      closeNavigation();
      mobileToggle.focus();
    }
  });
})();
