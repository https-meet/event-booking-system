import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const frontendDir = path.resolve(__dirname, '..');
const reportDir = path.resolve(frontendDir, '../docs/test-report');
fs.mkdirSync(reportDir, { recursive: true });

const result = spawnSync('npx', ['vitest', 'run', '--coverage', '--no-color'], {
  cwd: frontendDir,
  shell: true,
  encoding: 'utf8',
  env: {
    ...process.env,
    TZ: 'Asia/Kolkata',
    NO_COLOR: '1',
  },
});

const combinedOutput = [result.stdout || '', result.stderr || ''].join('\n').trim() + '\n';
fs.writeFileSync(path.join(reportDir, 'frontend-test-report.txt'), combinedOutput, 'utf8');

process.stdout.write(combinedOutput);
process.exit(result.status ?? 1);
