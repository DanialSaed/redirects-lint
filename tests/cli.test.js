'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const pkg = require('../package.json');
const BIN = path.join(__dirname, '..', 'bin', 'redirects-lint.js');

function run(args) {
  return spawnSync(process.execPath, [BIN, ...args], { encoding: 'utf8' });
}

function withFile(contents, fn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'redirects-lint-'));
  const file = path.join(dir, '_redirects');
  fs.writeFileSync(file, contents);
  try {
    return fn(file);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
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

test('a valid file exits 0 with no output', () => {
  withFile('/a /b 301\n', (file) => {
    const result = run([file]);
    assert.equal(result.status, 0);
    assert.equal(result.stdout, '');
  });
});

test('a file with a syntax error exits 1 and prints file:line', () => {
  withFile('/a /b\n/only-one\n', (file) => {
    const result = run([file]);
    assert.equal(result.status, 1);
    assert.equal(
      result.stdout,
      `${file}:2: expected "source destination [code]"\n`,
    );
  });
});

test('a missing file exits 2 with a message', () => {
  const result = run([path.join(os.tmpdir(), 'no-such-redirects-file-xyz')]);
  assert.equal(result.status, 2);
  assert.match(result.stderr, /cannot read/);
});

test('a duplicated source exits 1 and names the earlier line', () => {
  withFile('/a /one\n/a /two\n', (file) => {
    const result = run([file]);
    assert.equal(result.status, 1);
    assert.match(result.stdout, /:2: source "\/a" is already used on line 1/);
  });
});

test('a redirect loop exits 1 and is reported with its line', () => {
  withFile('/a /b\n/b /a\n', (file) => {
    const result = run([file]);
    assert.equal(result.status, 1);
    assert.match(result.stdout, /:1: redirect loop: \/a -> \/b -> \/a/);
  });
});

test('--platform netlify accepts a netlify-only status and a forced rule', () => {
  withFile('/store /closed 404\n/best /cats.html 200!\n', (file) => {
    const result = run(['--platform', 'netlify', file]);
    assert.equal(result.status, 0);
  });
});

test('--platform cloudflare rejects a netlify forced rule', () => {
  withFile('/best /cats.html 200!\n', (file) => {
    const result = run(['--platform=cloudflare', file]);
    assert.equal(result.status, 1);
    assert.match(result.stdout, /:1: status "200!" is not a number/);
  });
});

test('an unknown platform is a usage error', () => {
  withFile('/a /b\n', (file) => {
    const result = run(['--platform', 'vercel', file]);
    assert.equal(result.status, 2);
    assert.match(result.stderr, /--platform must be one of/);
  });
});

test('--format json prints one object per problem with file, line and message', () => {
  withFile('/a /b\n/a /c\n', (file) => {
    const result = run(['--format', 'json', file]);
    assert.equal(result.status, 1);
    const parsed = JSON.parse(result.stdout);
    assert.deepEqual(parsed, [
      { file, line: 2, message: 'source "/a" is already used on line 1; this rule never runs' },
    ]);
  });
});

test('--format json prints an empty array and exit 0 for a clean file', () => {
  withFile('/a /b\n', (file) => {
    const result = run(['--format=json', file]);
    assert.equal(result.status, 0);
    assert.deepEqual(JSON.parse(result.stdout), []);
  });
});

test('an unknown --format is a usage error', () => {
  withFile('/a /b\n', (file) => {
    const result = run(['--format', 'xml', file]);
    assert.equal(result.status, 2);
    assert.match(result.stderr, /--format must be one of: text, json/);
  });
});

test('--format github prints an error annotation per problem', () => {
  withFile('/a /b\n/a /c\n', (file) => {
    const result = run(['--format', 'github', file]);
    assert.equal(result.status, 1);
    const lines = result.stdout.trim().split('\n');
    assert.equal(lines.length, 1);
    assert.match(lines[0], /^::error file=.*,line=2::source "\/a" is already used on line 1; this rule never runs$/);
  });
});

test('--format github escapes percent signs so annotation text is not mangled', () => {
  withFile('/50%25 /b\n/50%25 /c\n', (file) => {
    const result = run(['--format', 'github', file]);
    assert.equal(result.status, 1);
    assert.match(result.stdout, /::source "\/50%2525" is already used/);
  });
});
