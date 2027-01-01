# redirects-lint

A linter for `_redirects` files used by Cloudflare Pages and Netlify. It is meant to run in CI and fail the build when a redirect file is wrong in a way the platform will silently ignore.

**Status: 0.1.0 is a skeleton.** It only supports `--help` and `--version`. Linting is not implemented yet.

## The problem

A `_redirects` file is plain text, and the platforms do not reject many mistakes. A rule that is listed after an earlier rule with the same source never runs. A rule that sends a page back to itself loops. Cloudflare Pages stops at 2,000 static and 100 dynamic redirects. Nothing warns you about any of this until a visitor hits a 404 or a loop.

## Planned usage (not implemented yet)

```sh
npx redirects-lint _redirects
```

The planned checks are shadowed rules, redirect loops, and Cloudflare's limits. The exact rules and exit codes will be documented when they exist.

## Development

```sh
npm run lint
npm test
```

No runtime dependencies. Requires Node.js 22 or newer.

## License

MIT, see [LICENSE](LICENSE).
