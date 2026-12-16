# Metaphor Map

Lorekeeper tracks what I read and watch, so the library metaphor fits it unusually well:

- A **library** (Reading, Watching) is a **wing**.
- A **category** is a **shelf** in that wing.
- A **title** is a **volume**.
- A **tag** is an entry in the **subject index**.

Plain labels stay exactly as they are today (they are also the e2e contract). The flavour lives in a secondary subtitle, tooltips, empty states and dividers.

| Today                             | Library equivalent                                            | Plain label (unchanged)                              | Flavour subtitle                                     | Parity rows   |
| --------------------------------- | ------------------------------------------------------------- | ---------------------------------------------------- | ---------------------------------------------------- | ------------- |
| Dashboard                         | **The Atrium** (home)                                         | Dashboard                                            | "Welcome back. Your desk is as you left it."         | D1–D6, S1     |
| Continue shelf                    | **On the desk** (open volumes)                                | Continue                                             | "Pick up where you left off."                        | D3            |
| Favourites (existing flag)        | **Pinned volumes**                                            | Favourites                                           | "Kept within reach."                                 | L6, T2        |
| Recently updated                  | **Recently shelved**                                          | Recently updated                                     | "Latest changes."                                    | D5            |
| Stat cards                        | **Brass gauges** on the lectern                               | Total / Completed / Average score / Behind the recap | "At a glance."                                       | D2            |
| Charts                            | **Plates** (ink-and-brass figures)                            | Status, Score distribution, Activity, …              | "Plates and figures."                                | D4            |
| Welcome state                     | **The empty hall**                                            | Welcome                                              | "The shelves are bare. Bring in your first volumes." | D6            |
| Library (table view)              | **The Catalog listing** (card-catalog ledger rows)            | Library / Table view                                 | "Every volume, in order."                            | L1, L3–L5, L9 |
| Library (card view)               | **The Shelves** (book spines and covers)                      | Library / Card view                                  | "Browse the shelves."                                | L2, L3, L12   |
| Library switch Reading / Watching | **Wings**                                                     | Reading, Watching                                    | "East wing / West wing" (flavour only)               | L6, D1        |
| Filter bar                        | **Shelf labels**                                              | Status, Category, Tags, More, Views                  | "Narrow the shelf."                                  | L6, L7, L8    |
| Saved views                       | **Bookmarks** (ribbons)                                       | Views                                                | "Return to a shelf you liked."                       | L8            |
| Bulk bar                          | **Cart** at the end of the aisle                              | Selected N                                           | "Handle several at once."                            | L11           |
| Categories (sidebar and manager)  | **Shelves**                                                   | Categories                                           | "Name, colour and order your shelves."               | S2, S3, M1    |
| Tags page                         | **The Subject Index**                                         | Tags                                                 | "Tidy the index."                                    | M2            |
| Drawer                            | **The Reading Desk** (open volume, two-page spread when wide) | Title details                                        | "Open on the desk."                                  | T1–T7         |
| Drawer: notes / left off          | **Marginalia**                                                | Notes, Left off                                      | "Margin notes."                                      | T2            |
| Drawer: links                     | **Cross-references**                                          | Links                                                | "Where to read or watch."                            | T4            |
| Drawer: activity                  | **Ledger entries** (per volume)                               | Activity                                             | "Dated entries."                                     | T6            |
| Quick add                         | **Acquisitions**                                              | Add title                                            | "Shelve a new volume."                               | T8            |
| Command palette ⌘K                | **The Catalog** (card-catalog search)                         | Command palette / Search titles                      | "Seek a volume."                                     | S7, S10, T9   |
| Import / Export                   | **The Bindery**                                               | Import / Export                                      | "Bring volumes in, send copies out."                 | I1–I3         |
| Backups                           | **The Vault**                                                 | Backups                                              | "Safekeeping."                                       | I4, G3        |
| AniList                           | **The Far Archive** (outside catalog)                         | AniList                                              | "Match volumes to a distant catalog."                | A1–A3, T5     |
| Settings                          | **The Workshop**                                              | Settings                                             | "Adjust the lamps and tools."                        | G1–G4         |
| Toasts                            | **Slips** (paper notes)                                       | (unchanged text)                                     | none                                                 | S12           |
| Error and empty states            | **Quiet library scenes**                                      | (unchanged text)                                     | one line of voice                                    | S13           |
| Keyboard help                     | **The Rules of the Reading Room**                             | Keyboard shortcuts                                   | "Keys for the quick."                                | S11           |
| Search box                        | **Seek a volume** field                                       | Search titles                                        | none                                                 | S7            |

## Not in the app today (needs approval, see the Approval List in the Phase 0 report)

| Library idea            | Why it isn't free                                                                                                                                                                                                                                             |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **The Ledger** (screen) | The app has only a per-title timeline and the "Recently updated" list. A global history screen is new behaviour. Until approved, the Ledger exists only as the per-volume "Ledger entries" in the Reading Desk and the "Recently shelved" list in the Atrium. |
| **Ex Libris** (About)   | There is no About screen, no version display and no `THIRD-PARTY-LICENSES.md` today. An About screen shows version and licences: new UI content, no behaviour change, but I'll treat it as an addition and ask.                                               |
