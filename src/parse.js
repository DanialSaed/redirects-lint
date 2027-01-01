'use strict';

// Parses a _redirects file into rules and syntax errors.
// Format per line: "source destination [code] [!]". Lines starting with "#" are comments.
// Platforms:
//   cloudflare (default): https://developers.cloudflare.com/pages/configuration/redirects/
//   netlify: https://docs.netlify.com/manage/routing/redirects/redirect-options/

const PLATFORMS = {
  cloudflare: {
    label: 'Cloudflare Pages',
    defaultCode: 302,
    codes: new Set([301, 302, 303, 307, 308, 200]),
    maxLineLength: 1000,
  },
  netlify: {
    label: 'Netlify',
    defaultCode: 301,
    codes: new Set([200, 301, 302, 404]),
    maxLineLength: null,
  },
};

const PLATFORM_NAMES = Object.keys(PLATFORMS);

function parseRedirects(text, options = {}) {
  const platformName = options.platform || 'cloudflare';
  const platform = PLATFORMS[platformName];
  if (!platform) {
    throw new Error(`unknown platform "${platformName}"; use one of: ${PLATFORM_NAMES.join(', ')}`);
  }

  const rules = [];
  const errors = [];

  text.split(/\r?\n/).forEach((raw, index) => {
    const line = index + 1;
    const trimmed = raw.trim();
    if (trimmed === '' || trimmed.startsWith('#')) {
      return;
    }
    if (platform.maxLineLength !== null && raw.length > platform.maxLineLength) {
      errors.push({ line, message: `line is longer than ${platform.maxLineLength} characters` });
      return;
    }

    const fields = trimmed.split(/\s+/);
    let force = false;

    // Netlify: a forced rule ends in "!" (as its own field, or appended to the status).
    if (platformName === 'netlify' && fields[fields.length - 1] === '!') {
      force = true;
      fields.pop();
    }

    if (fields.length < 2 || fields.length > 3) {
      errors.push({ line, message: 'expected "source destination [code]"' });
      return;
    }

    let [from, to, codeText] = fields;
    if (!from.startsWith('/')) {
      errors.push({ line, message: `source "${from}" must start with "/"` });
      return;
    }

    let status = platform.defaultCode;
    if (codeText !== undefined) {
      if (platformName === 'netlify' && codeText.endsWith('!')) {
        force = true;
        codeText = codeText.slice(0, -1);
      }
      const code = Number(codeText);
      if (!Number.isInteger(code)) {
        errors.push({ line, message: `status "${codeText}" is not a number` });
        return;
      }
      if (!platform.codes.has(code)) {
        errors.push({ line, message: `status ${code} is not supported by ${platform.label}` });
        return;
      }
      status = code;
    }

    rules.push({ line, from, to, status, force });
  });

  return { rules, errors };
}

module.exports = { parseRedirects, PLATFORM_NAMES };

