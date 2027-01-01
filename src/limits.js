'use strict';

// Cloudflare Pages limits per _redirects file (developers.cloudflare.com/pages/configuration/redirects/):
// 2,000 static redirects and 100 dynamic redirects. A dynamic redirect uses a splat or a placeholder.
// Each rule past a limit is reported once, on the line where the limit is exceeded.

const MAX_STATIC = 2000;
const MAX_DYNAMIC = 100;
const PLACEHOLDER = /[*]|:[A-Za-z]\w*/;

function isDynamic(rule) {
  return PLACEHOLDER.test(rule.from) || PLACEHOLDER.test(rule.to);
}

function findLimitErrors(rules) {
  const errors = [];
  let staticCount = 0;
  let dynamicCount = 0;

  for (const rule of rules) {
    if (isDynamic(rule)) {
      dynamicCount += 1;
      if (dynamicCount === MAX_DYNAMIC + 1) {
        errors.push({
          line: rule.line,
          message: `more than ${MAX_DYNAMIC} dynamic redirects (splats or placeholders); Cloudflare Pages ignores the rest`,
        });
      }
    } else {
      staticCount += 1;
      if (staticCount === MAX_STATIC + 1) {
        errors.push({
          line: rule.line,
          message: `more than ${MAX_STATIC} static redirects; Cloudflare Pages ignores the rest`,
        });
      }
    }
  }

  return errors;
}

module.exports = { findLimitErrors };
