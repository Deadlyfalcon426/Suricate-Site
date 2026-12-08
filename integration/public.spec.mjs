import { test, expect } from '@playwright/test';

const paths = ['/index.html', '/animals.html', '/collection.html', '/checkout.html', '/team.html', '/updates.html', '/404.html', '/500.html'];

test('all public pages hydrate without errors and share one session request per load', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error' && /hydrat|React error/i.test(message.text())) errors.push(message.text()); });
  let requests = 0;
  await page.route('**/api/auth/session', async route => {
    requests++;
    await route.fulfill({ status: 401, body: 'Signed out' });
  });
  for (const path of paths) {
    const previous = requests;
    await page.goto(path);
    await expect(page.locator('.account-toggle')).toBeVisible();
    await expect(page.locator('[data-auth-login]')).toBeAttached();
    await expect.poll(() => requests).toBe(previous + 1);
    await expect(page.locator('[data-session-status]')).toHaveText('You are signed out.');
  }
  expect(errors).toEqual([]);
});

test('every public page has complete usable content without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, ignoreHTTPSErrors: true });
  const page = await context.newPage();
  for (const path of paths) {
    await page.goto('https://127.0.0.1:8788' + path);
    await expect(page.locator('body > header')).toHaveCount(1);
    await expect(page.locator('main h1')).not.toBeEmpty();
    await expect(page.locator('footer [data-footer-socials] a')).toHaveCount(3);
    if (path === '/team.html') await expect(page.locator('.staff-card')).toHaveCount(10);
    if (path === '/animals.html') await expect(page.locator('.card')).toHaveCount(20);
    if (path === '/index.html') {
      await page.locator('summary').last().click();
      await expect(page.locator('details').last()).toHaveAttribute('open', '');
    }
  }
  await context.close();
});
