'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { parseRedirects } = require('../src/parse');

const netlify = (text) => parseRedirects(text, { platform: 'netlify' });

test('netlify defaults to status 301', () => {
  const { rules, errors } = netlify('/old /new\n');
  assert.deepEqual(errors, []);
  assert.equal(rules[0].status, 301);
});

test('netlify accepts 404 for custom error pages and 200 for rewrites', () => {
  const { rules, errors } = netlify('/store /closed 404\n/app /index.html 200\n');
  assert.deepEqual(errors, []);
  assert.deepEqual(rules.map((r) => r.status), [404, 200]);
});

test('a "!" after the status forces the rule', () => {
  const { rules } = netlify('/best /cats.html 200!\n');
  assert.equal(rules[0].force, true);
  assert.equal(rules[0].status, 200);
});

test('a "!" as its own field forces the rule', () => {
  const { rules, errors } = netlify('/best /cats.html 301 !\n');
  assert.deepEqual(errors, []);
  assert.equal(rules[0].force, true);
  assert.equal(rules[0].status, 301);
});

test('a "!" with no status forces the default 301', () => {
  const { rules, errors } = netlify('/a /b !\n');
  assert.deepEqual(errors, []);
  assert.equal(rules[0].force, true);
  assert.equal(rules[0].status, 301);
});

test('a forced status that is not supported is reported under Netlify', () => {
  const { errors } = netlify('/a /b 410!\n');
  assert.match(errors[0].message, /status 410 is not supported by Netlify/);
});

test('cloudflare rejects a "!" as a status suffix', () => {
  const { errors } = parseRedirects('/a /b 200!\n', { platform: 'cloudflare' });
  assert.match(errors[0].message, /is not a number/);
});

test('cloudflare still defaults to 302', () => {
  const { rules } = parseRedirects('/a /b\n');
  assert.equal(rules[0].status, 302);
});

test('an unknown platform name throws', () => {
  assert.throws(() => parseRedirects('/a /b\n', { platform: 'vercel' }), /unknown platform/);
});

test('netlify has no line-length limit in this linter', () => {
  const { errors } = netlify(`/${'a'.repeat(1500)} /b\n`);
  assert.deepEqual(errors, []);
});

test('netlify rejects 307 and 308, which its docs do not list as supported', () => {
  const { errors } = netlify('/a /b 307\n/c /d 308\n');
  assert.equal(errors.length, 2);
  assert.match(errors[0].message, /status 307 is not supported by Netlify/);
});
