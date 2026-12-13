# Report 0048 — Audit before making the repository public

## Status

Complete. The four parts were checked for the working tree and for every object reachable from every branch and tag known to this clone. No file was changed except `docs/specs/0048-public-audit.md` and this report. No secret value is written here, and the personal figures found are named by location, not repeated.

**Verdict: no-go as things stand.** No secret was ever committed. But three issues must be settled first:

- Eight third-party design shots and a video that may not be redistributed. They have been in the history since the second commit.
- No licence file.
- The project lead's personal email address, used as the author of 43 commits.

The first and third need the history to be rewritten. GitHub keeps the old commits of the 26 merged pull requests, so the rewritten history should go into a **new repository**. Do not make the current repository public. The ordered actions are at the end.

## Scope and method

- **History covered.** 69 commits: the local `main`, 27 remote-tracking branches (`origin/*`) and 12 tags (`v0.1.0` to `v0.6.0`). Two root commits are in the history, `35085f0` (README only) and its child `56165e4`. That makes 4,675 distinct blobs: 3,051 paths ever committed, 3,021 of them in the current tree.
- **Blob scan.** Every blob was read from the object store with `git cat-file --batch` and scanned by scripts kept outside the repository. Every match was printed masked to its first 4 characters. The scans covered:
  - token formats: GitHub, Google/YouTube, AWS, DeepL, JWT, private keys, bearer and cookie headers, Garmin OAuth and session names;
  - `NAME=value` assignments for passwords, secrets, tokens and keys;
  - URLs with credentials;
  - high-entropy strings;
  - emails, phone numbers, IPv4 addresses, host names, user paths and personal names;
  - names of code-generation tools and their instruction files.
- **Image metadata.** Every image blob was checked for metadata: PNG text chunks, EXIF, SVG creator tags, MP4 atoms.
- **Screenshot sources.** Each image folder under `docs/` was classified from what its report says about the data it was taken on. Images where the data could be real were then opened and checked by eye: the inspiration, reference and target images, and samples from 0012, 0031, 0032 and 0034.
- **Not opened.** `.env` and other untracked secret files. Whether they are ignored was checked with `git ls-files --others --ignored --exclude-standard`.

## Summary of findings

| # | Severity | Where | What | Fix needs |
| --- | --- | --- | --- | --- |
| C1 | **blocker** | `docs/design/inspiration/` (8 files), since `56165e4` | Third-party product mockups and a video, with no right to redistribute | Removal in a new commit **and** history rewrite |
| C3 | **blocker** | repository root, never present | No `LICENSE` file and no `license` field, although the repository is meant to be GPL-3.0 | New commit |
| B5 | **should fix** | 43 of 69 commits (author and committer), from `35085f0` to `898f797` | A personal address, which also gives the surname | History rewrite |
| B1a | **should fix** (decision) | `docs/specs/0008-demo-data.md` line 23, `docs/reports/0015-alcohol-in-drinks.md` line 47 | The demo data is stated to be built on the project lead's real weight milestones; 0015 quotes the real goals row read from `lifeos` | New commit to stop the exposure; history rewrite to remove it |
| B1b | **should fix** (decision) | `docs/specs/0041-source-hero-polish.md` line 26, `docs/reports/0041-source-hero-polish.md` line 92 | Real Evolution score figures read on the Pi | New commit; history rewrite to remove it |
| B2a | **should fix** (decision) | `docs/design/references/0040-today-hero-source.png`, since `c719e07` | Reference image with figures unlike the demo data, probably real | New commit; history rewrite to remove it |
| B4a | **should fix** | `docs/operations/raspberry-pi.md` lines 10 to 15, `docs/specs/0032-production-release.md` line 26 | The runbook described the device's network exposure, the share's folder name and paths | New commit (history acceptable) |
| C4 | **should fix** | `apps/api/test/catalog-fixtures/tvmaze-*`, `apps/api/test/dictionary-fixtures/{kaikki,free-dictionary}-*` | Recorded responses carrying share-alike licensed text, with no credit | New commit (credits) |
| B1c | acceptable | default profile, migration `20261118210000_settings_and_profile`, tests, every app screenshot | The project lead's first name as the default display name | — |
| B1d | acceptable (decision) | `docs/ideas.md` lines 32, 36, 39, 58 and 59; `docs/specs/0015-alcohol-in-drinks.md` line 25 | Personal habits, named by location only | — |
| B3 | acceptable | reports 0012 to 0046 | Table-by-table row counts and checksums of the real `lifeos`, never its contents | — |
| B4b | acceptable | tests, reports 0030 and 0032, `infra/` | Private addresses as test values, the Docker subnet default, `Europe/Brussels` | — |
| C2 | acceptable | `apps/web/public/favicon.svg`, the icons, the Onest font in 3 exploration pages | CC BY 4.0 and OFL-1.1 material, compatible with GPL-3.0 | Optional credit lines |
| A | acceptable | whole history | No secret, no `.env`, no dump, backup, export, database or Garmin data file ever committed | — |
| D | acceptable | whole history | No mention of code-generation tools, no attribution trailer, no instruction file | — |

The 26 merge commits use GitHub no-reply addresses and need nothing.

## Part A — Secrets

**A1. Keys, tokens, passwords, connection strings, cookies, session data.** None found, in the current tree or in history.

- **Credential-shaped matches are test placeholders.**
  - Assignments and URLs with a password: 128 matches in 46 paths. Every value is a placeholder: `change-me`, `ci-t…`, `unus…`, `s@cr…`, `real…` (`real-key`, `real-deepl`, `real-youtube` in a test), `pass`, `pw`, `p`.
  - The releases token of `apps/api/test/fake-updates.ts` is built from a repeated fragment.
- **Tracked example files hold no values.**
  - `.env.example` and `infra/.env.production.example` leave every secret empty.
  - `infra/.env.production.example` gives the registry as `ghcr.io/owner-name-in-lower-case`.
  - No real account or registry owner name appears anywhere: GitHub links use `owner/lifeos`.
- **No real token or session value of any service.** This covers Garmin, YouTube, DeepL, GitHub, GHCR, the database and the updater secret.
  - Garmin appears only as variable names and the invented fixtures of `apps/api/test/garmin-fixtures/`: activity ids `9000xx`, `userProfilePk` 1, zero coordinates, names starting "Invented".
  - The updater secret is generated on the Pi and never committed.
- **High-entropy strings are not secrets.** They are:
  - YouTube video ids and URLs in tests;
  - file paths;
  - image digests in `infra/Dockerfile` and the workflows;
  - the fake commit `0123…`;
  - fonts and PNGs embedded as base64 in three exploration pages.
- **The workflows are safe.** They use only `${{ secrets.GITHUB_TOKEN }}` and `${{ github.token }}`, with scoped `permissions`. The token reaches `docker login` through `--password-stdin` and is never echoed.

**A2. Committed data files.** None, ever.

- Across all 3,051 paths, the only env-style files are `.env.example` and `infra/.env.production.example`.
- No `.sql` except the 24 migrations, and no `.gz`, `.zip`, `.db`, `.sqlite`, `.dump`, `.fit`, `.tcx` or `.gpx`.
- Nothing under `backups/`, `exports/`, `infra/data/` or `.cache/`.
- `.env` exists in the working tree and is ignored. `exports/` exists and is ignored.

**A3. Ignore files.**

| Item | `.gitignore` | `.dockerignore` |
| --- | --- | --- |
| `.env`, `.env.*` (examples kept) | covered | covered (`/.env`, `/.env.*`) |
| Backups (`BACKUPS_PATH`, `backups/` from the repository root) | `/backups/` | `/backups` |
| Exports | `/exports/` | `/exports` |
| Files storage | Lives outside the repository (`FILES_ROOT`), nothing to cover | — |
| Thumbnail cache, updates state (`.cache/…`) | `.cache/` (any depth) | `/.cache` |
| Production data folder (`infra/data/`) | covered | covered |
| Preview data | Lives in the `lifeos_preview` database only; `tools/local` writes no data file into the repository | `/tools/local`, `/apps/api/scripts/preview` |
| Generated Prisma client, `dist/`, `coverage/` | covered | covered |

The only untracked file not ignored is this task's spec. One gap is worth closing: no extension-based rule catches a dump or export saved outside those folders, for example a `.sql.gz` dropped at the root. See Proposals.

## Part B — Personal data

**B1a. Real weight milestones (should fix, decision).**

- `docs/specs/0008-demo-data.md` line 23 says the demo data "is built around his real milestones" and lists three weights with dates.
- The same figures run through:
  - the demo generator (`apps/api/src/application/demo/demo-weight.ts`, `generate-demo-data.ts`) and its tests;
  - the two design targets;
  - most specs and reports from 0007 on;
  - almost every screenshot of the Body area and the Today recap.
- `docs/reports/0015-alcohol-in-drinks.md` line 47 quotes the real goals row copied from `lifeos`: the alcohol and running targets and the weight plan, which match those milestones.
- On their own the figures read as demo values. Only these two lines say they are real.
- **Recommended:** decide whether this is acceptable.
  - If it is not, a new commit rewording spec 0008 line 23 and report 0015 line 47 removes the statement from the current tree. Rule 11 makes specs verbatim, so the spec change needs your approval.
  - The same history rewrite as C1 can replace both lines in every past commit (a replace-text pass).
  - Changing the demo figures themselves would mean regenerating about 700 screenshots. It is not needed once the link is gone.

**B1b. Real Evolution score figures (should fix, decision).**

- The spec 0041 context quotes the score line read on the Pi (line 26).
- Report 0041 quotes the Pi's pillar points (line 92).
- These are small, but they are real figures from the production database.
- **Recommended:** the same replace-text pass, if you want them gone. Otherwise accept them.

**B1c. First name (acceptable).** The project lead's first name is:

- the initial display name (`apps/api/src/domain/profile/profile.ts` line 17);
- the row inserted by migration `20261118210000_settings_and_profile` line 43;
- used in about 20 test files, explorations 04, 05 and 06, specs and reports 0003, 0029 and 0042;
- shown in the user chip of every app screenshot.

It is already public as the GitHub display name. Changing an applied migration is not advisable.

**B1d. Personal habits (acceptable, decision).**

- `docs/ideas.md` records:
  - personal details in the drinks section;
  - personal details in the nicotine idea (lines 58 and 59);
  - personal details in the language ideas (lines 32 and 36);
  - personal details in the music idea (line 39).
- `docs/specs/0015-alcohol-in-drinks.md` line 25 is written about the project lead.

These describe what the app tracks, and nothing names a third party. They are acceptable if you are comfortable with them.

**Names, places, contacts.**

- The demo names and places are invented, as spec 0008 requires. They are in `demo-texts.ts`, `demo-calendar.ts` and similar files: "Romain", "La Grange Bleue", "Chez Marcel", "Dinner at Mum's", "Tom's birthday", and so on.
- Report 0008 line 37 quotes a weight and an evening found in the development database. The same paragraph says they were scripted test data, not real.
- Not found anywhere:
  - real email addresses (all are on `example.org`, `db.example`, `.local` or `.internal`);
  - phone numbers or street addresses;
  - an employer;
  - the surname;
  - a real birth date (1990 and 1988 belong to invented demo contacts).

**B2. Screenshots under `docs/`: 802 images.** Every image in history is still in the current tree, with a single version. So no image exists only in history.

| Folder | Images | Class | Reason |
| --- | --- | --- | --- |
| `docs/design/inspiration/` | 8 | third-party (see C1) | Product shots of other companies (Callione, Firma, Foreman, an appointments product, Lumivide, Starline/stacks.com) and a showcase video; not LifeOS |
| `docs/design/target/` | 2 | demo, built on real milestones | Mockups showing the weight plan of B1a, the first name and the invented outing "Concert at La Grange Bleue with Romain" |
| `docs/design/references/0040-today-hero-source.png` | 1 | **unknown, probably real** | Spec 0040 only calls it "the reference image". Its weight, score, alcohol-free timer and records (a 10 km run, a best sleep score, with dates) match no demo day, and the weight fits the real trend |
| `docs/design/explorations/01` to `06` | 86 | demo | Mockups drawn by the exploration tools from illustrative figures (README of 01: "Timer values are illustrative") |
| `docs/reports/0002` to `0046` | 705 | demo | Each report states its source: `lifeos_test` seeded with the demo generator, a scratch PostgreSQL server of the run, or `lifeos_preview` (fictional demo data). Files (0030, 0031) ran with `FILES_ROOT` forced to a scratch folder of test files. Release and update captures (0032 to 0035) ran on a check stack in Docker Desktop with demo dumps and placeholder versions and commits. No report says a capture was taken on the Pi or on `lifeos` |

None of these PNGs carries text metadata. The JPG is a WebP file with no EXIF. The MP4 header names a browser-side conversion library, which fits a downloaded showcase clip.

**B3. Reports that read the real `lifeos`.** They list counts, checksums and migration levels, never row contents (apart from B1a and B1b):

- 0012: Garmin day and sleep row counts after a live sync;
- 0013 to 0026: table-by-table row counts of `lifeos`;
- 0017 and 0018: checksums of the drink rows and of the one real calendar event;
- 0023: number of real day rows copied for a proof;
- 0032, 0042, 0044, 0045 and 0046: table and row totals;
- 0035: the number of stored instants on the Pi.

Acceptable: they show how much you use the app, not what you logged.

**B4. Network details.**

- **Pi runbook (should fix, new commit).** `docs/operations/raspberry-pi.md` (and spec 0032 line 26, which dictated it) describes the Pi:
  - operating system, memory and disks;
  - the share's folder name, also in `infra/.env.production.example`;
  - the data paths under `/mnt/ssd`;
  - a description of the device's network exposure.
- It holds no IP address, host name or username: spec 0032 asked for exactly that and it was followed. Commands use `<user>@<pi-address>`.
- That description is reconnaissance material for anyone who later reaches the network.
- **Recommended:** remove the network description and use a neutral share name in the runbook and the example file. The history can stay, since nothing in it points to the network.
- **Test values and defaults (acceptable).**
  - Private addresses in tests (`192.168.1.x`, `10.0.0.x`, `10.8.0.2`, `172.30.232.x`) are test values.
  - `172.30.80.0/24` is the documented Docker subnet default.
  - `raspberrypi.local`, `pi.local` and `db.local` appear only in tests.
  - `Europe/Brussels` gives a region, nothing more.

**B5. Commit metadata.**

| Identity | Role | Commits | Kind |
| --- | --- | --- | --- |
| `Loic1363 <personal address>` | author and committer | 43 (every non-merge commit, from the root `35085f0` to `898f797`) | **personal address**, which also reveals the surname |
| `Loïc <…+Loic1363@users.noreply.github.com>` | author | 26 (pull request merges) | GitHub no-reply |
| `GitHub <noreply@github.com>` | committer | 26 (same merges) | GitHub no-reply |

The address appears in no file. **Recommended:** rewrite authors and committers to the no-reply address with a mailmap pass, in the same rewrite as C1. Then:

- set that address as `user.email` for this repository;
- turn on GitHub's "Keep my email addresses private" and "Block command line pushes that expose my email".

## Part C — Third-party content and licensing

**C1. Inspiration files (blocker, history rewrite).** All eight were added in `56165e4` and are still in the tree:

- `calendar-week.png`
- `grouped-tasks.png`
- `kpi-appointments.png`
- `kpi-board.jpg`
- `life-goals.mp4`
- `primary-areas-calendar.png`
- `primary-areas-calendar-full.png`
- `task-lists.png`

They are design shots of other products, in the style of Dribbble shots, with those products' names and fake users. `kpi-board.jpg` is really a WebP file, as served by an image CDN. They are copyrighted works of their designers, and no licence allows republishing them. Releasing them under GPL-3.0 is not allowed.

**Recommended:**

1. Delete the folder.
2. Remove the links to it from `docs/design/visual-reference.md`, which describes them, and from any spec or report that links them. A spec citing a file name in prose can stay.
3. Purge the folder from history with a path filter in the rewrite.

**C2. Assets with compatible licences (acceptable).**

- **Icons.** Solar icons come from `@solar-icons/react`: MIT code, drawings under CC BY 4.0 by 480 Design. `README.md` line 353 already credits them.
  - `apps/web/public/favicon.svg` embeds one Solar path, and `docs/design/explorations/06-today-redesign/tools/icons.mjs` renders Solar icons.
  - CC BY 4.0 may be combined with GPL-3.0 with the credit kept.
- **Fonts.** Onest (OFL-1.1) comes in through `@fontsource/onest` and is embedded as base64 WOFF2 in three exploration `preview.html` files (02, 04, 05).
  - The OFL allows bundling with any software. Strictly, it asks for its notice to travel with the font: a credit line naming Onest and the OFL covers it.
  - Newsreader (exploration 01) appears only as pixels in screenshots.
- **Other images and figures.** The gym figure SVGs, the character and badge PNGs and all other images were generated by this project's own scripts.

**C3. Licence file (blocker, new commit).**

- No `LICENSE` or `COPYING` file has ever been committed.
- No `package.json` declares a `license`, and the README states none.
- A public repository without a licence is "all rights reserved", not GPL-3.0.
- **Recommended:**
  - Add the GPL-3.0 text as `LICENSE`.
  - Add `"license": "GPL-3.0-only"` (or `-or-later`, your choice) to each `package.json`.
  - Add a licence and credits section to the README.

**C4. Recorded API responses (should fix, new commit).**

- `tvmaze-show-the-office.json` (74 kB) and the other `tvmaze-*` fixtures are real TVmaze responses: CC BY-SA 4.0 data.
- The `kaikki-*` and `free-dictionary-*` fixtures carry Wiktionary text: CC BY-SA.
- The `open-library-*` and `my-memory-*` fixtures are short and factual.
- CC BY-SA 4.0 is one-way compatible with GPL-3.0, so keeping them is allowed if TVmaze and Wiktionary are credited (README credits section, or a note in each fixture folder).

**C5. Vendored code.**

- None: `node_modules/` was never committed, and no tracked file has a foreign copyright or licence header.
- Installed dependencies are MIT, ISC, Apache-2.0, BSD, BlueOak, MPL-2.0, Unlicense, 0BSD and OFL. They also include `sharp`'s libvips build (LGPL-3.0, compatible). All are compatible with GPL-3.0.
- The one exception is `elkjs` (EPL-2.0). It comes only through the Prisma CLI's studio as a dev-optional dependency, so it is neither shipped in an image nor stored in the repository.

## Part D — Project rules

**D1.** Searched in every blob, every path and every commit message, body and trailer:

- the names of code-generation tools and assistants;
- attribution phrases ("generated by", "co-authored-by");
- robot markers.

No mention found. The matches were unrelated words:

- the CSS `cursor` property;
- "assistant to the regional manager", a vocabulary test phrase;
- "generated by `apps/web/scripts/gym-figures`" and "thumbnails generated by sharp".

No commit has a `Co-authored-by` or `Signed-off-by` trailer.

**D2.** No instruction file addressed to development tools exists, now or in history. `.github/` only ever held `workflows/ci.yml` and `workflows/release.yml`.

## Two kinds of fixes

**New commit only** (the item is in the current tree, and its history may stay):

- C3: licence file and `license` fields.
- C2 and C4: credits for Solar, Onest, TVmaze and Wiktionary.
- B4a: the network description and the share-name lines.
- The link updates that go with C1.
- If you accept B1a, B1b and B2a in history, only the current files need changing.

**History rewrite** (the item must disappear from past commits):

- C1: `docs/design/inspiration/`, present since `56165e4`.
- B5: the personal address on 43 commits.
- If you decide they must go: B1a (spec 0008 line 23, report 0015 line 47), B1b (spec and report 0041), and B2a (`docs/design/references/0040-today-hero-source.png`, since `c719e07`).

**Why a new repository.** On GitHub, a force-pushed rewrite does not erase the old commits:

- each of the 26 merged pull requests keeps its `refs/pull/N/head`;
- old commit ids stay reachable by URL until GitHub collects them.

Publishing the rewritten history in a **new repository** avoids both. A single-commit history of the cleaned tree is the simplest variant, if the history is not needed in public.

## Deviations

1. **Read-only git commands beyond the allowed list.** The spec lists `git log`, `show`, `grep`, `rev-list`, `cat-file`, `ls-files` and `count-objects`. I also ran three listing commands that read refs and write nothing:
   - `git branch -a` and `git tag` with no argument, to list branches and tags;
   - `git for-each-ref` once, to count refs.

   I report them here rather than hide them.
2. **Branches and refs that exist only on GitHub were not seen.** That covers branches never fetched and the `refs/pull/*` refs. The spec forbids fetching, so "every branch and tag" means every one this clone knows: 1 local branch, 27 remote-tracking branches and 12 tags. The new-repository recommendation makes this gap harmless.
3. **No build or test run.** Rule 10 asks for one, but no code or configuration changed. No progress file was kept: the audit was one continuous phase.
4. **Sensitive values are not repeated in this report.** It is a file of a repository about to go public. The weights, scores, personal address and share name are pointed to by location instead of quoted, and the address is masked.

## Proposals for later specs

1. Add defensive ignore rules for `*.sql`, `*.sql.gz`, `*.dump`, `*.db`, `*.sqlite`, `*.fit`, `*.tcx`, `*.gpx` and `*.tar.gz` outside the migrations, so a dump saved in the wrong folder cannot be committed.
2. Add a secret scan to CI (pattern and entropy based, failing the build), and a check that fails when a file under `docs/` is a non-project image without a credit.
3. Once the repository is public, the Releases API no longer needs a token to read published versions. The releases token in Settings → Versions, and its expiry warning, could become optional.
4. Add a contributor note on the GPL-3.0 licence and on keeping real data out of specs and reports (counts only).

## Go or no-go

**No-go** until actions 1 to 6 below are done. After them, **go**, by publishing a new repository rather than changing the visibility of the current one.

## Actions, in order

1. **Decide B1a, B1b, B1d and B2a:** keep or remove the real figures and the 0040 reference image, and confirm whether the reference shows real data.
2. **In the current repository, as a new commit:**
   - delete `docs/design/inspiration/` and update the links to it;
   - add `LICENSE` (GPL-3.0) and the `license` fields;
   - add a README credits section for Solar icons (CC BY 4.0), Onest (OFL-1.1), TVmaze (CC BY-SA 4.0) and Wiktionary (CC BY-SA);
   - remove the network description and the share-name lines from the Pi runbook and the example environment file;
   - apply the B1a, B1b and B2a removals you chose in step 1.
3. **In a fresh clone, rewrite the history**, then run this audit's scans again on the result:
   - purge `docs/design/inspiration/` (and, per step 1, the 0040 reference image) from every commit;
   - replace the lines chosen in step 1;
   - map the personal address to the GitHub no-reply address for author and committer;
   - re-create the tags on the rewritten commits.
4. **Set the identity and email privacy.** Set this repository's `user.email` to the no-reply address, and turn on GitHub's email privacy and "block pushes that expose my email".
5. **Publish the rewritten history** (or a single squashed commit) to a **new** GitHub repository. Check that it shows no pull request refs and no old commit ids.
6. **Point the Pi's updater at the new repository.** Set `LIFEOS_RELEASES_REPOSITORY` and the image names it uses (GHCR package names and visibility) to the new repository, before the next update.
7. **Make the new repository public.** Then archive or delete the old private one, once the Pi updates from the new one.
