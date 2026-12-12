const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const backendDir = path.resolve(__dirname, '..');
const reportDir = path.resolve(backendDir, '../docs/test-report');
fs.mkdirSync(reportDir, { recursive: true });

const result = spawnSync('npx', ['jest', '--coverage', '--runInBand', '--colors=false'], {
  cwd: backendDir,
  shell: true,
  encoding: 'utf8',
});

const combinedOutput = [result.stdout || '', result.stderr || ''].join('\n').trim() + '\n';
fs.writeFileSync(path.join(reportDir, 'backend-test-report.txt'), combinedOutput, 'utf8');

const lines = combinedOutput.split(/\r?\n/);
const covStart = lines.findIndex((line) => line.startsWith('----------|'));
if (covStart !== -1) {
  const covLines = [];
  for (let i = covStart; i < lines.length; i += 1) {
    if (lines[i].trim() === '' && covLines.length > 0) break;
    covLines.push(lines[i]);
  }
  fs.writeFileSync(
    path.join(reportDir, 'backend-coverage.txt'),
    covLines.join('\n') + '\n',
    'utf8',
  );
}

const htmlSrc = path.join(backendDir, 'coverage', 'lcov-report');
const htmlDest = path.join(reportDir, 'backend-coverage-html');
if (fs.existsSync(htmlSrc)) {
  fs.rmSync(htmlDest, { recursive: true, force: true });
  fs.cpSync(htmlSrc, htmlDest, { recursive: true });
}

process.stdout.write(combinedOutput);
process.exit(result.status ?? 1);
