'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { parseRedirects } = require('../src/parse');
const { findRedirectLoops } = require('../src/loops');

function loopsIn(text) {
  return findRedirectLoops(parseRedirects(text).rules);
}

test('a chain that ends without returning is not a loop', () => {
  assert.deepEqual(loopsIn('/a /b\n/b /c\n'), []);
});

test('a rule that points to itself is a loop', () => {
  assert.deepEqual(loopsIn('/a /a 301\n'), [
    { line: 1, message: 'redirect loop: /a -> /a' },
  ]);
});

test('two rules that point at each other are reported once', () => {
  assert.deepEqual(loopsIn('/a /b\n/b /a\n'), [
    { line: 1, message: 'redirect loop: /a -> /b -> /a' },
  ]);
});

test('a loop reached from outside the loop is reported once, at the loop', () => {
  const errors = loopsIn('/start /a\n/a /b\n/b /a\n');
  assert.equal(errors.length, 1);
  assert.equal(errors[0].message, 'redirect loop: /a -> /b -> /a');
});

test('external destinations are not followed', () => {
  assert.deepEqual(loopsIn('/a https://example.com/a\n'), []);
});

test('destinations with query or fragment use the path part', () => {
  assert.deepEqual(loopsIn('/a /b?x=1\n/b /a#top\n'), [
    { line: 1, message: 'redirect loop: /a -> /b -> /a' },
  ]);
});

test('placeholders and splats are not followed', () => {
  assert.deepEqual(loopsIn('/blog/* /blog/:splat\n/blog/x /blog/*\n'), []);
});

test('status 200 proxy rules are not followed', () => {
  assert.deepEqual(loopsIn('/a /b 200\n/b /a\n'), []);
});

test('only the first rule for a source is followed', () => {
  // The second /a rule never runs, so /a -> /b is the only edge and there is no loop.
  assert.deepEqual(loopsIn('/a /b\n/a /a\n/b /c\n'), []);
});
