(() => {
  /** @typedef {{ authenticated: true, staffId: string, name: string, roles: string[] }} StaffSession */
  const login = document.querySelector('[data-auth-login]');
  const dashboard = document.querySelector('[data-auth-dashboard]');
  const logout = document.querySelector('[data-auth-logout]');
  const menuStatus = document.querySelector('[data-session-status]');
  const dashboardStatus = document.querySelector('[data-dashboard-status]');
  const dashboardLogin = document.querySelector('[data-dashboard-login]');
  const greeting = document.querySelector('[data-staff-greeting]');
  const identity = document.querySelector('[data-staff-identity]');
  const name = document.querySelector('[data-staff-name]');
  const roles = document.querySelector('[data-staff-roles]');
  const retries = document.querySelectorAll('[data-session-retry]');
  /** @type {AbortController|null} */
  let pending = null;

  /** @param {Element|null} element @param {boolean} visible @returns {void} */
  function show(element, visible) {
    if (element instanceof HTMLElement) element.hidden = !visible;
  }
  /** @param {unknown} value @returns {value is StaffSession} */
  function validSession(value) {
    if (!value || typeof value !== 'object') return false;
    const record = /** @type {Record<string, unknown>} */ (value);
    return record.authenticated === true && typeof record.staffId === 'string' && !!record.staffId.trim() &&
      typeof record.name === 'string' && !!record.name.trim() && Array.isArray(record.roles) &&
      record.roles.length > 0 && record.roles.every(role => typeof role === 'string' && !!role.trim());
  }
  /** @param {'loading'|'anonymous'|'error'|'authenticated'} state @param {StaffSession|null} [staff] @returns {void} */
  function render(state, staff = null) {
    const authenticated = state === 'authenticated' && staff !== null;
    show(login, state === 'anonymous');
    show(dashboard, authenticated);
    show(logout, authenticated);
    show(identity, authenticated);
    show(dashboardLogin, state === 'anonymous');
    retries.forEach(element => show(element, state === 'error'));
    if (greeting) greeting.textContent = staff ? `Hi, ${staff.staffId}` : 'Staff dashboard';
    if (name) name.textContent = staff?.name || '';
    if (roles) roles.replaceChildren(...(staff?.roles || []).map(role => {
      const item = document.createElement('li');
      item.textContent = role;
      return item;
    }));
    const message = state === 'loading' ? 'Checking session…' : state === 'error' ?
      'Unable to check your session. Please retry.' : state === 'anonymous' ? 'You are signed out.' : '';
    if (menuStatus) menuStatus.textContent = message;
    if (dashboardStatus) dashboardStatus.textContent = message;
    show(menuStatus, !authenticated);
    show(dashboardStatus, !authenticated);
  }
  /** @returns {Promise<void>} */
  async function refresh() {
    pending?.abort();
    const controller = new AbortController();
    pending = controller;
    render('loading');
    const timeout = window.setTimeout(() => controller.abort(), 10000);
    try {
      const response = await fetch('/api/auth/session', {
        credentials: 'same-origin', cache: 'no-store', signal: controller.signal
      });
      if (pending !== controller) return;
      if (response.status === 401 || response.status === 403) {
        render('anonymous');
        return;
      }
      if (!response.ok) throw new Error('Session unavailable');
      const value = await response.json();
      if (!validSession(value)) throw new Error('Invalid session response');
      if (pending === controller) render('authenticated', value);
    } catch {
      if (pending === controller) render('error');
    } finally {
      window.clearTimeout(timeout);
      if (pending === controller) pending = null;
    }
  }
  retries.forEach(button => button.addEventListener('click', () => { void refresh(); }));
  window.addEventListener('pageshow', event => { if (event.persisted) void refresh(); });
  // Clear identity before a page enters the browser's back/forward cache.
  window.addEventListener('pagehide', () => {
    pending?.abort();
    pending = null;
    render('loading');
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void refresh();
    else {
      pending?.abort();
      pending = null;
      render('loading');
    }
  });
  void refresh();
})();
