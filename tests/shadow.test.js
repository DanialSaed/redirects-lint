'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { parseRedirects } = require('../src/parse');
const { findShadowedRules } = require('../src/shadow');

test('no duplicate sources means no shadowed rules', () => {
  const { rules } = parseRedirects('/a /b\n/c /d\n');
  assert.deepEqual(findShadowedRules(rules), []);
});

test('a later rule with the same source is reported with the first line', () => {
  const { rules } = parseRedirects('/a /one 301\n/b /two\n/a /three 301\n');
  assert.deepEqual(findShadowedRules(rules), [
    { line: 3, message: 'source "/a" is already used on line 1; this rule never runs' },
  ]);
});

test('three rules with the same source report both later ones against the first', () => {
  const { rules } = parseRedirects('/a /1\n/a /2\n/a /3\n');
  const errors = findShadowedRules(rules);
  assert.equal(errors.length, 2);
  assert.match(errors[0].message, /already used on line 1/);
  assert.match(errors[1].message, /already used on line 1/);
});

test('trailing slash is a different source and is not reported', () => {
  const { rules } = parseRedirects('/a /b\n/a/ /b\n');
  assert.deepEqual(findShadowedRules(rules), []);
});
