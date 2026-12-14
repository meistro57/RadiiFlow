# RadiiFlow: working rules

- **Changelog:** every change that ships adds an entry to `CHANGELOG.md` under `## [Unreleased]`, in the Added / Changed / Fixed groups. Write it in plain shop language and reference issue numbers.
- **Releasing:**
  - Rename `[Unreleased]` to `[X.Y.Z] — YYYY-MM-DD` and start a fresh `[Unreleased]`.
  - Bump `js/version.js`, `package.json` and `main.go`. `test/version.test.mjs` enforces that they match.
  - Update the README version badge.
- **Tests:** run `npm test` (Node 18+, no installs). Add tests for any estimating, geometry or import logic.
- **FlowCore:** `vendor/flowcore/` and `tools/flowcore/` are synced from FlowCore — never edit them here. Fix FlowCore and run its `sync.sh`; `test/flowcore.test.mjs` fails on a hand edit.
- **No shop data in git:** real prices, kit price lists, roller quotes, logos stay in `private/` or outside the repo. Defaults are placeholders only.
- **Units:** dimensions shown to users are imperial feet-inches with fractions, not decimals. Everything internal is inches; angles are degrees.
- **Code checks are screening, not engineering.** Keep that distinction in UI copy and docs.
