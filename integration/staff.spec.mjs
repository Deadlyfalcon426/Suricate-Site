import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { createHmac } from 'node:crypto';

const roster = JSON.parse(await readFile(new URL('../data/staff.json', import.meta.url), 'utf8'));
const [staffId, member] = Object.entries(roster).find(([, person]) => typeof person.UID === 'string');
const origin = 'https://127.0.0.1:8788';
function token(uid = member.UID, expiresAt = Date.now() + 3600000) {
  const payload = Buffer.from(JSON.stringify({ staffUID: uid, expiresAt })).toString('base64url');
  return payload + '.' + createHmac('sha256', process.env.SURICATE_TEST_SECRET).update(payload).digest('base64url');
}
async function signIn(context) {
  await context.addCookies([{ name: '__Host-suricate_session', value: token(), url: origin, httpOnly: true, secure: true, sameSite: 'Lax' }]);
}
async function options(page) {
  await page.getByRole('button', { name: 'More options' }).click();
}

test('Pages middleware denies private routes for missing, invalid, expired and unauthorized sessions', async ({ request }) => {
  for (const [value, status] of [[null, 401], ['invalid', 401], [token(member.UID, Date.now() - 1), 401], [token('unknown'), 403]]) {
    for (const path of ['/staff/dashboard', '/staff/dashboard/']) {
      const response = await request.get(path, { headers: value ? { Cookie: `__Host-suricate_session=${value}` } : {} });
      expect(response.status()).toBe(status);
      expect(response.headers()['cache-control']).toContain('no-store');
      expect(await response.text()).not.toContain('Under development');
      expect(await response.text()).not.toContain(member.name);
    }
  }
  expect((await request.get('/team.html')).status()).toBe(200);
  for (const path of ['/staff', '/staff.html']) {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status()).toBe(301);
    expect(new URL(response.headers().location, origin).pathname).toBe('/team');
  }
  const deniedLogout = await request.get('/api/auth/logout', { maxRedirects: 0 });
  expect(deniedLogout.headers()['set-cookie']).toBeUndefined();
  expect(deniedLogout.status()).toBeGreaterThanOrEqual(400);
});

test('dashboard identity, private headers and native POST logout through real Functions', async ({ page, context }, testInfo) => {
  await signIn(context);
  const response = await page.goto('/staff/dashboard');
  expect(response.status()).toBe(200);
  expect(response.headers()['cache-control']).toBe('private, no-store');
  expect(response.headers()['x-robots-tag']).toContain('noindex');
  expect(await response.text()).not.toContain(member.name);
  await expect(page.getByRole('heading', { name: `Hi, ${staffId}` })).toBeVisible();
  await expect(page.locator('[data-staff-name]')).toHaveText(member.name);
  await expect(page.locator('[data-staff-roles] li')).toHaveText(member.roles);
  await expect(page.getByText('Under development')).toBeVisible();
  await expect(page.locator('body > header')).toHaveCount(1);
  await expect(page.locator('footer [data-footer-socials]')).toHaveCount(1);
  await expect(page.locator('[data-floating-socials]')).toHaveCount(0);
  await options(page);
  await expect(page.locator('[data-auth-dashboard]')).toBeVisible();
  await expect(page.locator('[data-auth-login]')).toBeHidden();
  await page.screenshot({ path: testInfo.outputPath('dashboard-desktop.png'), fullPage: true });
  await page.setViewportSize({ width: 375, height: 900 });
  await page.screenshot({ path: testInfo.outputPath('dashboard-mobile.png'), fullPage: true });
  const post = page.waitForRequest(request => new URL(request.url()).pathname === '/api/auth/logout');
  await page.locator('[data-auth-logout] button').click();
  expect((await post).method()).toBe('POST');
  await page.waitForURL(origin + '/');
  expect((await context.cookies()).some(cookie => cookie.name === '__Host-suricate_session')).toBe(false);
  await options(page);
  await expect(page.locator('[data-auth-login]')).toBeVisible();
  const privateResponse = await page.goto('/staff/dashboard');
  expect(privateResponse.status()).toBe(401);
});

for (const width of [1280, 375]) {
  test(`menu, theme, focus and mobile navigation at ${width}px`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/index.html');
    await options(page);
    await expect(page.locator('[data-auth-login]')).toBeVisible();
    const current = await page.locator('html').getAttribute('data-theme');
    await page.locator('.theme-toggle').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', current === 'dark' ? 'light' : 'dark');
    await page.screenshot({ path: testInfo.outputPath('theme-menu.png'), fullPage: true });
    await page.keyboard.press('Escape');
    await expect(page.locator('#account-options')).toBeHidden();
    await expect(page.locator('.account-toggle')).toBeFocused();
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', current === 'dark' ? 'light' : 'dark');
    await options(page);
    await page.locator('.account-toggle').focus();
    await page.keyboard.press('Tab');
    await expect(page.locator('.theme-toggle')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('[data-auth-login]')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('#account-options')).toBeHidden();
    await options(page);
    await page.locator('h1').click();
    await expect(page.locator('#account-options')).toBeHidden();
    if (width < 650) {
      await options(page);
      await page.locator('.menu-toggle').click();
      await expect(page.locator('#account-options')).toBeHidden();
      await expect(page.locator('#navigation')).toBeVisible();
      await options(page);
      await expect(page.locator('#navigation')).toBeHidden();
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
}

test('session failures clear identity, offer retry, and recover safely', async ({ page, context }) => {
  await signIn(context);
  await page.goto('/staff/dashboard');
  await expect(page.locator('[data-staff-name]')).toHaveText(member.name);
  let mode = 'server';
  await page.route('**/api/auth/session', async route => {
    if (mode === 'network') await route.abort();
    else if (mode === 'malformed') await route.fulfill({ status: 200, json: { authenticated: true, name: '<img onerror=alert(1)>' } });
    else if (mode === 'expired') await route.fulfill({ status: 401, body: 'Expired' });
    else await route.fulfill({ status: 500, body: 'Unavailable' });
  });
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  for (const failure of ['server', 'network', 'malformed']) {
    mode = failure;
    if (failure !== 'server') await page.locator('main [data-session-retry]').click();
    await expect(page.locator('[data-staff-identity]')).toBeHidden();
    await expect(page.locator('[data-staff-name]')).toBeEmpty();
    await expect(page.locator('main [data-session-retry]')).toBeVisible();
  }
  mode = 'expired';
  await page.locator('main [data-session-retry]').click();
  await expect(page.locator('[data-dashboard-login]')).toBeVisible();
  await expect(page.locator('main [data-session-retry]')).toBeHidden();
});

test('restoring a page refreshes the shared session once and escapes identity text', async ({ page }) => {
  let calls = 0;
  await page.route('**/api/auth/session', async route => {
    calls++;
    await route.fulfill({ json: { authenticated: true, staffId: 'test-id', name: '<img src=x onerror=alert(1)>', roles: ['<script>bad()</script>'] } });
  });
  // Middleware still requires a real signed cookie; API response rendering is tested separately.
  await signIn(page.context());
  await page.goto('/staff/dashboard');
  await expect(page.locator('[data-staff-name]')).toHaveText('<img src=x onerror=alert(1)>');
  expect(calls).toBe(1);
  await expect(page.locator('[data-staff-identity] img, [data-staff-identity] script')).toHaveCount(0);
  await page.evaluate(() => {
    window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }));
  });
  await expect(page.locator('[data-staff-name]')).toBeEmpty();
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
  await expect(page.locator('[data-staff-name]')).not.toBeEmpty();
  expect(calls).toBe(2);
});
