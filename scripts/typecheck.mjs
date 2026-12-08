import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const compiler = fileURLToPath(new URL('../node_modules/typescript/bin/tsc', import.meta.url));
let failed = false;

// Check every environment even when an earlier one reports source errors.
for (const config of ['tsconfig.json', 'src/tsconfig.json', 'src/static/tsconfig.json', 'functions/tsconfig.json']) {
  console.log(`Type checking ${config}`);
  const result = spawnSync(process.execPath, [compiler, '--project', config, '--noEmit'], {
    cwd: root,
    stdio: 'inherit'
  });
  if (result.error) console.error(result.error.message);
  if (result.status !== 0) failed = true;
}

process.exitCode = failed ? 1 : 0;
