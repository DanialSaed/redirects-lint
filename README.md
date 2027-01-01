# redirects-lint

A command-line linter for Cloudflare Pages `_redirects` files. Run it in CI so a broken redirect fails the build instead of quietly doing nothing on your live site.

Cloudflare ignores some mistakes without any warning: a line it cannot parse, a rule that never runs because an earlier rule has the same source, a redirect loop, or a file past the platform limits. `redirects-lint` reports them with file and line numbers.

## Usage

Install from GitHub (not on npm yet):

```sh
npm install -g github:DanialSaed/redirects-lint
redirects-lint public/_redirects
```

Example, using [docs/example-redirects.txt](docs/example-redirects.txt):

```
$ redirects-lint docs/example-redirects.txt
docs/example-redirects.txt:3: redirect loop: /a -> /b -> /a
docs/example-redirects.txt:5: source "/old" is already used on line 2; this rule never runs
docs/example-redirects.txt:7: status 404 is not supported by Cloudflare Pages
```

Exit codes: `0` no problems, `1` problems found, `2` usage or read error.

## What it checks

| Check | Example |
| --- | --- |
| Syntax: one or two or three fields, source starts with `/`, status is 301, 302, 303, 307, 308 or 200, lines up to 1,000 characters | `/a` on its own |
| Shadowed rules: a later rule with the same source never runs | `/old /new` then `/old /other` |
| Redirect loops between static paths | `/a /b` and `/b /a` |
| Platform limits: 2,000 static and 100 dynamic redirects per file | the 2,001st static rule |

Comments (`#`) and blank lines are skipped. Line endings can be LF or CRLF.

## Scope

- Cloudflare Pages only. Netlify `_redirects` syntax is not supported yet.
- Exact comparisons only. `/a` and `/a/` are different sources. Splats and placeholders are not followed when looking for loops.
- Not checked: how overlapping splat and placeholder patterns resolve, or Pages Functions routes that ignore `_redirects`.

## Development

```sh
npm run lint
npm test
```

No runtime dependencies. Requires Node.js 22 or newer. Design notes are in [docs/design.md](docs/design.md).

## License

MIT, see [LICENSE](LICENSE).
