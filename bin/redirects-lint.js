#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const pkg = require('../package.json');
const { parseRedirects } = require('../src/parse');
const { findShadowedRules } = require('../src/shadow');
const { findRedirectLoops } = require('../src/loops');
const { findLimitErrors } = require('../src/limits');

const USAGE = [
  'Usage: redirects-lint [--help] [--version] <file>',
  '',
  'Checks a Cloudflare Pages _redirects file for syntax errors.',
  'Exit codes: 0 no errors, 1 errors found, 2 usage or read error.',
  '',
].join('\n');

function main(argv) {
  if (argv.includes('--version')) {
    process.stdout.write(`${pkg.version}\n`);
    return 0;
  }
  if (argv.includes('--help')) {
    process.stdout.write(USAGE);
    return 0;
  }
  const files = argv.filter((arg) => !arg.startsWith('-'));
  if (files.length !== 1 || files.length !== argv.length) {
    process.stderr.write(USAGE);
    return 2;
  }

  let text;
  try {
    text = fs.readFileSync(files[0], 'utf8');
  } catch (err) {
    process.stderr.write(`redirects-lint: cannot read ${files[0]}: ${err.code || err.message}\n`);
    return 2;
  }

  const { rules, errors } = parseRedirects(text);
  const problems = [...errors, ...findShadowedRules(rules), ...findRedirectLoops(rules), ...findLimitErrors(rules)].sort((a, b) => a.line - b.line);
  for (const error of problems) {
    process.stdout.write(`${files[0]}:${error.line}: ${error.message}\n`);
  }
  return problems.length === 0 ? 0 : 1;
}

process.exitCode = main(process.argv.slice(2));
