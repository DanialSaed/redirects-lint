# Design notes

## Why a linter at all

Cloudflare Pages accepts a `_redirects` file and silently drops lines it cannot use. A typo does not fail the deploy. The only visible effect is a visitor hitting a 404 or a loop. This tool moves that discovery into CI.

## Decisions

- **Exact source matching.** `/a` and `/a/` are treated as different sources, because that is how the platform matches them in the docs examples. Normalising them would hide a real difference, so the tool does not guess.
- **First rule wins.** The docs say the top-most redirect for a source is applied. Later duplicates are reported as shadowed, and loop detection follows only the first rule for each source.
- **Only static paths are followed for loops.** Splats and placeholders expand to many paths, so following them would need pattern matching that the docs do not define. Those rules are skipped rather than guessed.
- **Status 200 is a proxy, not a redirect.** It is excluded from loop detection.
- **No runtime dependencies.** The tool runs in CI images without an install step beyond Node.

## Source of the rules

- Syntax, status codes, the 1,000-character line limit and the 2,000 and 100 limits: [Cloudflare Pages redirects](https://developers.cloudflare.com/pages/configuration/redirects/index.md) and [Pages limits](https://developers.cloudflare.com/pages/platform/limits/#redirects).

## Known gaps

- Netlify syntax (`!` force flag, `netlify.toml` redirects) is not supported.
- Overlapping patterns (a splat that also matches a static rule below it) are not reported.
- CI is not yet wired up; see the open pull request for the workflow file.
