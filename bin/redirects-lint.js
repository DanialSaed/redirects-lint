#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const pkg = require('../package.json');
const { parseRedirects, PLATFORM_NAMES } = require('../src/parse');
const { findShadowedRules } = require('../src/shadow');
const { findRedirectLoops } = require('../src/loops');
const { findLimitErrors } = require('../src/limits');

const USAGE = [
  'Usage: redirects-lint [--platform cloudflare|netlify] [--help] [--version] <file>',
  '',
  'Checks a _redirects file for syntax errors, shadowed rules, redirect loops',
  'and platform limits. Default platform: cloudflare.',
  'Exit codes: 0 no problems, 1 problems found, 2 usage or read error.',
  '',
].join('\n');

function parseArgs(argv) {
  const args = { platform: 'cloudflare', files: [], help: false, version: false, error: null };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help') {
      args.help = true;
    } else if (arg === '--version') {
      args.version = true;
    } else if (arg === '--platform' || arg.startsWith('--platform=')) {
      const value = arg === '--platform' ? argv[(i += 1)] : arg.slice('--platform='.length);
      if (!PLATFORM_NAMES.includes(value)) {
        args.error = `--platform must be one of: ${PLATFORM_NAMES.join(', ')}`;
        return args;
      }
      args.platform = value;
    } else if (arg.startsWith('-')) {
      args.error = `unknown option ${arg}`;
      return args;
    } else {
      args.files.push(arg);
    }
  }
  return args;
}

function main(argv) {
  const args = parseArgs(argv);
  if (args.version) {
    process.stdout.write(`${pkg.version}\n`);
    return 0;
  }
  if (args.help) {
    process.stdout.write(USAGE);
    return 0;
  }
  if (args.error || args.files.length !== 1) {
    if (args.error) {
      process.stderr.write(`redirects-lint: ${args.error}\n`);
    }
    process.stderr.write(USAGE);
    return 2;
  }

  const file = args.files[0];
  let text;
  try {
    text = fs.readFileSync(file, 'utf8');
  } catch (err) {
    process.stderr.write(`redirects-lint: cannot read ${file}: ${err.code || err.message}\n`);
    return 2;
  }

  const { rules, errors } = parseRedirects(text, { platform: args.platform });
  const limitErrors = args.platform === 'cloudflare' ? findLimitErrors(rules) : [];
  const problems = [
    ...errors,
    ...findShadowedRules(rules),
    ...findRedirectLoops(rules),
    ...limitErrors,
  ].sort((a, b) => a.line - b.line);

  for (const problem of problems) {
    process.stdout.write(`${file}:${problem.line}: ${problem.message}\n`);
  }
  return problems.length === 0 ? 0 : 1;
}

process.exitCode = main(process.argv.slice(2));
