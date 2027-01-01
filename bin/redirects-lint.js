#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const pkg = require('../package.json');
const { parseRedirects, PLATFORM_NAMES } = require('../src/parse');
const { findShadowedRules } = require('../src/shadow');
const { findRedirectLoops } = require('../src/loops');
const { findLimitErrors } = require('../src/limits');

const FORMATS = ['text', 'json'];

const USAGE = [
  'Usage: redirects-lint [--platform cloudflare|netlify] [--format text|json] [--help] [--version] <file>',
  '',
  'Checks a _redirects file for syntax errors, shadowed rules, redirect loops',
  'and platform limits. Default platform: cloudflare. Default format: text.',
  'Exit codes: 0 no problems, 1 problems found, 2 usage or read error.',
  '',
].join('\n');

function parseArgs(argv) {
  const args = { platform: 'cloudflare', format: 'text', files: [], help: false, version: false, error: null };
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
    } else if (arg === '--format' || arg.startsWith('--format=')) {
      const value = arg === '--format' ? argv[(i += 1)] : arg.slice('--format='.length);
      if (!FORMATS.includes(value)) {
        args.error = `--format must be one of: ${FORMATS.join(', ')}`;
        return args;
      }
      args.format = value;
    } else if (arg.startsWith('-')) {
      args.error = `unknown option ${arg}`;
      return args;
    } else {
      args.files.push(arg);
    }
  }
  return args;
}

function formatProblems(file, problems, format) {
  if (format === 'json') {
    return `${JSON.stringify(problems.map((p) => ({ file, line: p.line, message: p.message })), null, 2)}\n`;
  }
  return problems.map((p) => `${file}:${p.line}: ${p.message}\n`).join('');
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

  process.stdout.write(formatProblems(file, problems, args.format));
  return problems.length === 0 ? 0 : 1;
}

process.exitCode = main(process.argv.slice(2));
