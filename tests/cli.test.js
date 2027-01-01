'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const path = require('node:path');

const pkg = require('../package.json');
const BIN = path.join(__dirname, '..', 'bin', 'redirects-lint.js');

function run(args) {
  return spawnSync(process.execPath, [BIN, ...args], { encoding: 'utf8' });
}

test('--help prints usage and exits 0', () => {
  const result = run(['--help']);
  assert.equal(result.status, 0);
  assert.match(result.stdout, /^Usage: redirects-lint/);
});

test('--version prints the package version and exits 0', () => {
  const result = run(['--version']);
  assert.equal(result.status, 0);
  assert.equal(result.stdout, `${pkg.version}\n`);
});

test('no arguments prints usage to stderr and exits 2', () => {
  const result = run([]);
  assert.equal(result.status, 2);
  assert.match(result.stderr, /^Usage: redirects-lint/);
});

test('a file argument exits 2 and says linting is not implemented yet', () => {
  const result = run(['_redirects']);
  assert.equal(result.status, 2);
  assert.match(result.stderr, /linting is not implemented yet/);
  assert.equal(result.stdout, '');
});
