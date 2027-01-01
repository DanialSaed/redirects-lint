#!/usr/bin/env node
'use strict';

const pkg = require('../package.json');

const USAGE = [
  'Usage: redirects-lint [--help] [--version] <file>',
  '',
  'Lints a _redirects file. Linting is not implemented yet:',
  'this version only supports --help and --version.',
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
  if (argv.length === 0) {
    process.stderr.write(USAGE);
    return 2;
  }
  process.stderr.write(
    'redirects-lint: linting is not implemented yet; only --help and --version work in 0.1.0\n',
  );
  return 2;
}

process.exitCode = main(process.argv.slice(2));
