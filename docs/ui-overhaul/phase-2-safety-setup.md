# Phase 2: Safety Setup

**Status:** Complete
**Date:** 2026-12-15
**Branch:** ui-redesign

## Goal

Isolate the redesign on its own git branch so `main` stays untouched and can be restored with one command. Record the Phase 1 docs there, and list any new dependency before it is added.

## What I Did

1. Confirmed the working tree was clean apart from the new, untracked `docs/ui-overhaul/` folder. `main` was at `c5395d8` ("Revise architecture diagram for clarity and accuracy").
2. Created the branch from `main` with `git switch -c ui-redesign`, before touching any app file.
3. Committed the Phase 1 docs (`docs/ui-overhaul/README.md`, `docs/ui-overhaul/phase-1-audit.md`) as `fe41a32` "Add UI overhaul Phase 1 audit docs". The repo's pre-commit guard `check-no-spreadsheets` passed.
4. Checked the one candidate dependency (`lucide-react`) on npm: version 1.92.0, ISC licence, peer dependency `react ^16.5.1 || … || ^19.0.0`. It was **not installed**; it is listed below for approval.
5. Wrote this file and updated `README.md`.

## Files Created

- `docs/ui-overhaul/phase-2-safety-setup.md`: this file.

## Files Modified

- `docs/ui-overhaul/README.md`: added the Phase 2 row.

No app source, route, data logic, dependency or build file was changed.

## Branch and Backup

| Item               | Value                                       |
| ------------------ | ------------------------------------------- |
| Redesign branch    | `ui-redesign` (local only; the user pushes) |
| Untouched original | `main` at `c5395d8`                         |
| Branch point       | `c5395d8`                                   |

### How to revert

To throw away the redesign entirely and go back to the original UI:

```bash
git switch main && git branch -D ui-redesign
```

To just look at the original UI without deleting anything:

```bash
git switch main
```

To undo the redesign after it has been merged into `main`, revert the merge commit, using the hash `git log` shows:

```bash
git revert -m 1 <merge-commit>
```

## Dependency Plan

The rule is to keep the existing stack and dependencies, and to name any small addition before adding it.

| Package                      | Status                                                           | Why                                                                                                                                                                                        | Cost                                                   | Alternative                                                                                                          |
| ---------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| `lucide-react` (1.92.0, ISC) | **Proposed, not installed.** Needs the user's OK before Phase 4. | A consistent 24×24, 2px-stroke icon family to replace the 22 mixed hand-drawn glyphs in `components/ui.tsx` (audit problem #10). Tree-shaken per icon, so only the icons used are bundled. | One runtime dependency; a few KB of SVG in the bundle. | Copy the needed Lucide SVG paths into `ui.tsx` by hand: no dependency, but every icon has to be maintained manually. |
| Fonts                        | No change                                                        | Inter Variable and Bricolage Grotesque Variable are already bundled through `@fontsource-variable/*`. They load offline and pass the strict CSP.                                           | None                                                   | Geist or Plus Jakarta Sans would each add a package for no clear gain.                                               |

Everything else (React 19, Vite 8, TanStack Query and Virtual, Zustand, plain CSS with variables) stays as it is.

## Key Decisions and Reasoning

- **A branch rather than a backup folder:** this is a git repo, so a branch is the cheapest and safest isolation. A backup copy would also duplicate `node_modules` and the iCloud-synced folder, and that folder has already produced stray " 2" duplicate files.
- **The branch was cut before any app file changed:** the only commits on it so far are docs, so `main` and `ui-redesign` differ only under `docs/ui-overhaul/`.
- **Commits stay local:** under the project's standing rule the user does all `git push`es. The push command is given below, but nothing was pushed.
- **The dependency is proposed, not installed:** the request says to name a new dependency before adding it. Phase 3 (tokens and theme) needs no new package, so the decision can wait until Phase 4.

## Problems Hit and How They Were Solved

None.

## How to Verify This Phase

```bash
git branch --show-current
```

This should print `ui-redesign`.

```bash
git log --oneline main..ui-redesign
```

This should list only the docs commits.

```bash
git diff --stat main ui-redesign -- apps packages go
```

This should print nothing, because no app code has changed yet.

To publish the branch (the user's step):

```bash
git push -u origin ui-redesign
```

## What Comes Next

Phase 3 builds the design system in `apps/web/src/styles/tokens.css`:

- The full colour token set (`--primary`, `--secondary`, `--accent`, `--bg`, `--surface`, `--surface-elevated`, `--border`, the text tokens and the status tokens) for both themes, all at WCAG AA contrast.
- A type scale, a strict 4px-based spacing scale, radii, layered shadows, glows and glass surfaces.
- Motion tokens and reduced-motion handling.
- On first load, a theme toggle that follows the system preference and saves the choice to localStorage.
