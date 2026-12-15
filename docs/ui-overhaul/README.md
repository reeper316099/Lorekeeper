# UI overhaul

This folder records the complete visual and UX redesign of the Lorekeeper web UI (`apps/web`), one file per phase. Functionality stays the same; only the look, layout and interaction polish change.

| Phase | Doc                                       | Summary                                                                                                                                                                                                                                                     |
| ----- | ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1     | [Audit](phase-1-audit.md)                 | Stack, all 18 screens and views, 13 user flows, 15 ranked design problems, the must-keep feature list, and the proposed "lantern-lit archive" direction.                                                                                                    |
| 2     | [Safety setup](phase-2-safety-setup.md)   | Created the `ui-redesign` branch from `main` (`c5395d8`), committed the Phase 1 docs, gave the one-line revert command, and proposed `lucide-react` (not yet installed).                                                                                    |
| 3     | [Design system](phase-3-design-system.md) | `tokens.css` rewritten into the full token set (lantern-lit archive palette, type scale, 4px spacing, radii, shadows, glass, motion), `base.css` added, theme follows the system on first load with no flash, and AA contrast enforced by `tokens.test.ts`. |

Phases still to come: 4 Component library, 5 Screen redesigns, 6 Quality check, 7 Final summary.
