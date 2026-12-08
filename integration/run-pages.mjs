import { cp, mkdir, mkdtemp, rm } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

// Use a clean runner directory so ignored developer credentials cannot override
// the ephemeral test binding, and local Wrangler state stays out of the real site.
const root = fileURLToPath(new URL('../', import.meta.url));
await mkdir(join(root, '.cache'), { recursive: true });
const directory = await mkdtemp(join(root, '.cache', 'pages-integration-'));
for (const path of ['public', 'tsconfig.json', 'functions', 'src/server', 'data/staff.json', '.suricate-generated']) {
  await cp(join(root, path), join(directory, path), { recursive: true });
}
const child = spawn(process.execPath, [join(root, 'node_modules/wrangler/bin/wrangler.js'),
  'pages', 'dev', 'public', '--ip', '127.0.0.1', '--port', '8788', '--local-protocol', 'https',
  '--compatibility-date', '2026-12-08', '--binding', `SESSION_SECRET=${process.env.SURICATE_TEST_SECRET}`
], { cwd: directory, stdio: 'inherit', env: { ...process.env, WRANGLER_SEND_METRICS: 'false' } });
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => child.kill(signal));
child.on('exit', async code => {
  await rm(directory, { recursive: true, force: true });
  process.exitCode = code ?? 1;
});
