'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { parseRedirects } = require('../src/parse');
const { findLimitErrors } = require('../src/limits');

function staticLines(count) {
  return Array.from({ length: count }, (_, i) => `/p${i} /q${i}`).join('\n') + '\n';
}

function dynamicLines(count) {
  return Array.from({ length: count }, (_, i) => `/d${i}/* /e${i}/:splat`).join('\n') + '\n';
}

test('2,000 static redirects is within the limit', () => {
  const { rules } = parseRedirects(staticLines(2000));
  assert.deepEqual(findLimitErrors(rules), []);
});

test('the 2,001st static redirect is reported on its line', () => {
  const { rules } = parseRedirects(staticLines(2001));
  assert.deepEqual(findLimitErrors(rules), [
    { line: 2001, message: 'more than 2000 static redirects; Cloudflare Pages ignores the rest' },
  ]);
});

test('100 dynamic redirects is within the limit', () => {
  const { rules } = parseRedirects(dynamicLines(100));
  assert.deepEqual(findLimitErrors(rules), []);
});

test('the 101st dynamic redirect is reported once', () => {
  const { rules } = parseRedirects(dynamicLines(103));
  const errors = findLimitErrors(rules);
  assert.equal(errors.length, 1);
  assert.equal(errors[0].line, 101);
  assert.match(errors[0].message, /more than 100 dynamic redirects/);
});

test('a placeholder in the destination alone makes a rule dynamic', () => {
  const { rules } = parseRedirects('/fixed /news/:id\n');
  assert.equal(findLimitErrors(rules).length, 0);
  const counted = findLimitErrors(parseRedirects(dynamicLines(100) + '/x /news/:id\n').rules);
  assert.equal(counted.length, 1);
  assert.equal(counted[0].line, 101);
});
