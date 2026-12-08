import { defineConfig } from '@playwright/test';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';

process.env.SURICATE_TEST_SECRET ||= randomBytes(32).toString('hex');

export default defineConfig({
  testDir: '.',
  testMatch: '*.spec.mjs',
  fullyParallel: false,
  workers: 1,
  timeout: 30000,
  use: { baseURL: 'https://127.0.0.1:8788', ignoreHTTPSErrors: true },
  webServer: {
    cwd: fileURLToPath(new URL('../', import.meta.url)),
    command: 'node integration/run-pages.mjs',
    url: 'https://127.0.0.1:8788/team.html',
    ignoreHTTPSErrors: true,
    reuseExistingServer: false,
    timeout: 90000,
    env: { WRANGLER_SEND_METRICS: 'false', SURICATE_TEST_SECRET: process.env.SURICATE_TEST_SECRET }
  }
});
