import { test, expect } from '@playwright/test';

for (const path of ['/index.html', '/team.html']) {
  test(`header controls stay aligned across themes and viewport sizes on ${path}`, async ({ page }, testInfo) => {
    for (const width of [1440, 1024, 768, 650, 390, 320]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      await expect(page.locator('.account-toggle')).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      for (const theme of ['light', 'dark']) {
        if (await page.locator('html').getAttribute('data-theme') !== theme) {
          await page.locator('.account-toggle').click();
          await page.locator('.theme-toggle').click();
          await page.keyboard.press('Escape');
        }
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
        const checkout = await page.locator('.bag-button').boundingBox();
        const toggle = await page.locator('.account-toggle').boundingBox();
        expect(checkout.height).toBe(44);
        expect(toggle.width).toBe(44);
        expect(toggle.height).toBe(44);
        expect(Math.abs(checkout.y - toggle.y)).toBeLessThan(1);
        expect(toggle.x - checkout.x - checkout.width).toBeCloseTo(8, 0);
        const header = await page.locator('body > header').boundingBox();
        await page.locator('.account-toggle').click();
        await expect(page.locator('#account-options')).toBeVisible();
        const dropdown = await page.locator('#account-options').boundingBox();
        expect(dropdown.y).toBeCloseTo(toggle.y + toggle.height + 8, 0);
        expect(dropdown.x).toBeGreaterThanOrEqual(0);
        expect(dropdown.x + dropdown.width).toBeLessThanOrEqual(width);
        expect(await page.locator('body > header').boundingBox()).toEqual(header);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        await page.screenshot({
          path: testInfo.outputPath(`header-${width}-${theme}.png`),
          clip: { x: 0, y: 0, width, height: Math.ceil(dropdown.y + dropdown.height + 16) }
        });
        await page.keyboard.press('Escape');
        await expect(page.locator('.account-toggle')).toBeFocused();
      }
    }
  });
}
