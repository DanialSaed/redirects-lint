'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');

test('the npm package ships only the CLI, source, README and LICENSE', () => {
  const output = execFileSync(
    'npm',
    ['pack', '--dry-run', '--json', '--ignore-scripts'],
    { cwd: ROOT, encoding: 'utf8', shell: process.platform === 'win32' },
  );
  const files = JSON.parse(output)[0].files.map((file) => file.path).sort();
  assert.deepEqual(files, [
    'LICENSE',
    'README.md',
    'bin/redirects-lint.js',
    'package.json',
    'src/limits.js',
    'src/loops.js',
    'src/parse.js',
    'src/shadow.js',
  ]);
});
