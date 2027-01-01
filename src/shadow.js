'use strict';

// Cloudflare Pages applies the top-most redirect for a source path.
// A later rule with the same source never runs, so it is reported.
// Only exact matches are compared; trailing slashes and case are not normalised.

function findShadowedRules(rules) {
  const firstLineBySource = new Map();
  const errors = [];

  for (const rule of rules) {
    const firstLine = firstLineBySource.get(rule.from);
    if (firstLine !== undefined) {
      errors.push({
        line: rule.line,
        message: `source "${rule.from}" is already used on line ${firstLine}; this rule never runs`,
      });
    } else {
      firstLineBySource.set(rule.from, rule.line);
    }
  }

  return errors;
}

module.exports = { findShadowedRules };
