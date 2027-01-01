'use strict';

// Parses a Cloudflare Pages _redirects file into rules and syntax errors.
// Format per line: "source destination [code]". Lines starting with "#" are comments.
// Source: https://developers.cloudflare.com/pages/configuration/redirects/

const DEFAULT_CODE = 302;
const REDIRECT_CODES = new Set([301, 302, 303, 307, 308]);
const PROXY_CODE = 200;
const MAX_LINE_LENGTH = 1000;

function parseRedirects(text) {
  const rules = [];
  const errors = [];

  text.split(/\r?\n/).forEach((raw, index) => {
    const line = index + 1;
    const trimmed = raw.trim();
    if (trimmed === '' || trimmed.startsWith('#')) {
      return;
    }
    if (raw.length > MAX_LINE_LENGTH) {
      errors.push({ line, message: `line is longer than ${MAX_LINE_LENGTH} characters` });
      return;
    }

    const fields = trimmed.split(/\s+/);
    if (fields.length < 2 || fields.length > 3) {
      errors.push({ line, message: 'expected "source destination [code]"' });
      return;
    }

    const [from, to, codeText] = fields;
    if (!from.startsWith('/')) {
      errors.push({ line, message: `source "${from}" must start with "/"` });
      return;
    }

    let status = DEFAULT_CODE;
    if (codeText !== undefined) {
      const code = Number(codeText);
      if (!Number.isInteger(code)) {
        errors.push({ line, message: `status "${codeText}" is not a number` });
        return;
      }
      if (!REDIRECT_CODES.has(code) && code !== PROXY_CODE) {
        errors.push({ line, message: `status ${code} is not supported by Cloudflare Pages` });
        return;
      }
      status = code;
    }

    rules.push({ line, from, to, status });
  });

  return { rules, errors };
}

module.exports = { parseRedirects };
