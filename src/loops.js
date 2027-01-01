'use strict';

// Follows static redirects from one path to the next and reports cycles.
// Only the first rule for a source is followed (later ones never run, see shadow.js).
// Only exact static paths are compared: splats, placeholders, external URLs,
// and status 200 (proxy) rules are not followed.

const PLACEHOLDER = /[*]|:[A-Za-z]\w*/;

function staticTarget(to) {
  const path = to.split(/[?#]/)[0];
  if (!path.startsWith('/') || PLACEHOLDER.test(path)) {
    return null;
  }
  return path;
}

function findRedirectLoops(rules) {
  const firstRuleBySource = new Map();
  for (const rule of rules) {
    if (!firstRuleBySource.has(rule.from)) {
      firstRuleBySource.set(rule.from, rule);
    }
  }

  const nextOf = (source) => {
    const rule = firstRuleBySource.get(source);
    if (!rule || rule.status === 200) {
      return null;
    }
    return staticTarget(rule.to);
  };

  const errors = [];
  const reportedCycles = new Set();

  for (const start of firstRuleBySource.keys()) {
    const walk = [];
    const indexInWalk = new Map();
    let current = start;
    while (current !== null && !indexInWalk.has(current)) {
      indexInWalk.set(current, walk.length);
      walk.push(current);
      current = nextOf(current);
    }
    if (current === null) {
      continue;
    }

    const cycle = walk.slice(indexInWalk.get(current));
    const key = [...cycle].sort().join('\n');
    if (reportedCycles.has(key)) {
      continue;
    }
    reportedCycles.add(key);

    const line = Math.min(...cycle.map((source) => firstRuleBySource.get(source).line));
    const path = [...cycle, cycle[0]].join(' -> ');
    errors.push({ line, message: `redirect loop: ${path}` });
  }

  return errors;
}

module.exports = { findRedirectLoops };
