# Report 0047 — A professional README and a documentation index

## Summary

Complete. `README.md` is now a 76-line front page: badges, tagline, preview, More screenshots, Made for one home, Features, Architecture, Quick start, Documentation, License and credits. `docs/README.md` indexes every document. Each section removed from the README now lives, with its content, in `docs/development.md`, `docs/features.md` or `docs/operations/production.md`. Five screenshots are in `docs/images/`, taken on demo data. No application code changed, and no git or gh command was run.

## Moved sections

| README section | Destination |
| --- | --- |
| Prerequisites, Setup, Commands, Demo data, Local preview | `docs/development.md` (same headings) |
| Garmin, Calendar, Outings people and the score, Gym, Routines, Chart insights | `docs/features.md` (same headings) |
| Learning, with Videos and Vocabulary | `docs/features.md#learning` |
| Files, with The Files lock and What Files does | `docs/features.md#files` |
| Production, with Fresh start, Backups and Settings of the API | `docs/operations/production.md` (Production is the title, its `###` sections became `##`) |
| Documentation | `docs/README.md`, which links all seven of its entries |
| Credits | README "License and credits", which links `docs/credits.md` |
| Opening sentence ("a personal dashboard…") | Replaced by the tagline the spec requires |

The text was moved by a script that splits the README at its `##` headings. The only changes are the relative links, rewritten for the new folders, and four cross-references that became links: "Files", "Backups", "The Files lock" and "releases". Each new document has one opening line. A line-by-line comparison against the old README found 268 non-empty lines: 250 unchanged, and the 18 others are exactly the changes listed above.

## Verification

- **Links:** 95 relative links checked in `README.md`, `docs/README.md`, the three new documents, `docs/architecture.md` and `docs/ideas.md`. 0 broken, anchors included.
- **Click depth from `docs/README.md`:** a breadth-first walk counted a folder link as one click that shows the folder's files and the README GitHub renders there. Of 1000 files under `docs/` (without `docs/private/`): all 163 Markdown documents, the achievements JSON, the three HTML previews and 76 images are within two clicks.
- **README structure:** the nine badges are on one source line. The seven static shields.io badges were fetched and return the expected text. The CI and Release badges were not fetched: their URLs carry the account name, and the repository is still private. The `<details>` block is valid. The images and the diagram resolve.
- **Checks:** `npm run build` exit 0, run before and after the document changes. `npm run format:check` exit 0. No test reads the documents. The full suites were still run once at the end: `npm run test` passed 8506 tests in five workspaces (441, 4363 with 2 skipped, 3482, 202, 18), and `npm run test:integration` passed 403 tests on `lifeos_test`.

## Choices

1. **Screenshots.** Taken with headless Edge on `lifeos_preview`, loaded by the preview's own `migrate` and `demo-data` commands into a scratch PostgreSQL container (127.0.0.1:5433). A guard refused any other target. `lifeos` was never reached. Style Classic, viewport captures, the reward chest closed first. The container was removed afterwards.
2. **Profile name.** The default profile name, set by migration `20261118210000_settings_and_profile`, is the project lead's real first name, and the top bar shows it. In the scratch database only, I renamed it "Alex" through `PUT /api/profile` before shooting.
3. **"Document" for the two-click rule.** Markdown documents, data files, HTML previews and top-level images are within two clicks. Some attachments are one click further: 705 report screenshots in per-report folders (each shown by its report, itself at two clicks), the 18 SVG figures of exploration 02, and the generator scripts under the exploration `tools/` folders, at three or four clicks.
4. **Extra index lines.** Criterion 2 needs a place for documents outside the spec's groups. The index adds: Features in detail and Production, an External services group (Garmin, catalogs, dictionaries), approved design targets, exploration folders, Images, the private-folder note and the first achievements catalog.
5. **Badges.** CI and Release use GitHub's own badges; the seven static badges use shields.io `style=flat`. The phone screenshot is an `<img width="390">`, so it does not stretch to full width.
6. **Formatting.** `docs/` is in `.prettierignore`. I ran Prettier on the four new documents once anyway, to realign the moved tables.

## Findings (not fixed, out of scope)

1. `docs/architecture.md` line 204 still says Files is set up in "`README.md`, 'Files'", and line 347 mentions "the routes of the README". Both now live in `docs/features.md`. Part C allowed no other change to that document.
2. ADR-0008 says the icon credit "appears in README.md". The README now links to `docs/credits.md`, which holds it. ADRs are never edited.
3. `docs/ideas.md` still lists "A CI status badge at the top of `README.md`", which this task delivered.
4. The preview and demo data show the default profile name, which is a real first name (Choice 2).

## Proposals for later specs

1. Give the demo data a fictional profile name.
2. Point the three stale references (Findings 1 to 3) at their new places.
3. Turn the scratch link and click-depth checker into the "check that verifies the links in all documentation files" already in the ideas backlog.

## Files

New: `docs/README.md`, `docs/development.md`, `docs/features.md`, `docs/operations/production.md`, five PNGs in `docs/images/`, `docs/specs/0047-professional-readme.md`, this report. Changed: `README.md`, `docs/architecture.md` (Part C only), `docs/ideas.md` (Part E only). `docs/images/architecture.svg` is untouched.
