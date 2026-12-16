# Phase 10: Documentation

Branch `arcane-library`. Docs only; no app code, tests or styles changed.

## Summary

- New [docs/DESIGN.md](../DESIGN.md): the standing design guide (materials, tokens, switches and fallbacks, the rules the tests enforce, how to add to the look).
- New `CHANGELOG.md` with an **Unreleased** entry for the redesign. The repo had no changelog before.
- `README.md` now links to DESIGN.md. The redesign index is complete through Phase 10.

## What changed

- `docs/DESIGN.md` (new), `CHANGELOG.md` (new), `README.md` (two links), `docs/arcane-library-redesign/README.md` (Phase 9 marked done, Phase 10 row, DESIGN.md link), this report.
- I did not bump the version or write a dated release entry. The release tag, `package.json` version and date are your call; the entry sits under "Unreleased".

## Evidence

- Each factual claim in DESIGN.md was taken from the files: token names and values from `tokens.css`, the media queries that hide the ambient light from `base.css`, font sizes and licences from the Phase 3 build and `THIRD-PARTY-LICENSES.md`, the lint and test rules from `scripts/check-design.mjs` and the test files. I corrected one wording slip while checking (textures are inline SVG data URIs, not image files).
- The accent default and legacy-accent upgrade come from `lib/store.ts` as described in Phase 3.

## Checks run

- Prettier on the whole repo, typecheck, lint plus design check: ran and passed after the doc changes.
- Unit, Go and e2e suites: **not re-run**, because nothing they cover changed since Phase 9 (docs only).
- Wails webviews: **not run** (stated in DESIGN.md and the changelog).

## Parity Map

No change since Phase 9: 31 ran, 21 partly run, 5 not run.

## Decisions

- Changelog is user-facing and plain; it names the known gaps (webviews, theme and accent race) rather than hiding them.
- DESIGN.md has a "Not verified" section so the Chromium-only status is not lost.

## Problems and risks

- Same open items as Phase 9: webviews untested, one unexplained `links.spec.ts` flake, CI on `main` and the `go-v0.2.0` release builds never checked.

## Approval List updates

None. A4, A5 and A8 remain "not built".

## Needs from me

- Push the branch and open the PR yourself (commands below), and choose a version if you want to release.

## Next phase

None. The redesign is complete.
