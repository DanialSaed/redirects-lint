'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { parseRedirects } = require('../src/parse');

test('parses source, destination and default 302', () => {
  const { rules, errors } = parseRedirects('/old /new\n');
  assert.deepEqual(errors, []);
  assert.deepEqual(rules, [{ line: 1, from: '/old', to: '/new', status: 302, force: false }]);
});

test('reads an explicit status code', () => {
  const { rules } = parseRedirects('/old https://example.com 301\n');
  assert.equal(rules[0].status, 301);
  assert.equal(rules[0].to, 'https://example.com');
});

test('skips blank lines and comments, keeps original line numbers', () => {
  const { rules, errors } = parseRedirects('# header\n\n/a /b 308\n');
  assert.deepEqual(errors, []);
  assert.equal(rules.length, 1);
  assert.equal(rules[0].line, 3);
});

test('accepts CRLF line endings', () => {
  const { rules, errors } = parseRedirects('/a /b\r\n/c /d\r\n');
  assert.deepEqual(errors, []);
  assert.equal(rules.length, 2);
});

test('reports a line with one field', () => {
  const { rules, errors } = parseRedirects('/only-one\n');
  assert.equal(rules.length, 0);
  assert.deepEqual(errors, [{ line: 1, message: 'expected "source destination [code]"' }]);
});

test('reports a line with too many fields', () => {
  const { errors } = parseRedirects('/a /b 301 extra\n');
  assert.equal(errors[0].line, 1);
});

test('reports a source that does not start with a slash', () => {
  const { errors } = parseRedirects('example.com/a /b\n');
  assert.match(errors[0].message, /must start with "\/"/);
});

test('reports a status that is not a number', () => {
  const { errors } = parseRedirects('/a /b moved\n');
  assert.match(errors[0].message, /is not a number/);
});

test('reports a status Cloudflare Pages does not support', () => {
  const { errors } = parseRedirects('/a /b 404\n');
  assert.match(errors[0].message, /status 404 is not supported/);
});

test('reports a line longer than 1000 characters', () => {
  const longLine = `/${'a'.repeat(1000)} /b\n`;
  const { errors } = parseRedirects(longLine);
  assert.match(errors[0].message, /longer than 1000/);
});

