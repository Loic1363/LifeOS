# Report 0050 — History rewrite into a clean copy

## Status

Complete. The rewritten history is in `C:\Users\FlowUP\vscode_project\LifeOS\05. REWRITE\rewrite`. Nothing was pushed. The working repository was not modified: its main is still `3e919ca`, and its only new files are this report and the spec. GitHub was contacted once, for the initial mirror clone.

Every privacy scan returns 0 on the rewritten history. All 12 tags are mapped. Build, lint, format:check and the full test suite pass on the rewritten main.

One acceptance criterion could not hold as written. The tip of main was not fully clean, so the rewritten main tree differs from the original in 4 documentation files (8 lines). The project lead chose this outcome when asked; see Part C.2 and Deviation 1.

No private value is written in this report. Removed text is named by file and line only.

## Rewrite folder

| Item | What it is |
| --- | --- |
| `original.git` | Mirror clone of GitHub, untouched: the "before" reference |
| `rewrite` | Normal clone of `original.git`, rewritten. This is what gets pushed later |
| `compare.git` | Scratch bare clone of `original.git` holding the rewritten main as `refs/rewritten/main`, used only for the tree diff |
| `tools/` | git-filter-repo 2.47.0 (`git_filter_repo.py`), installed with `pip install --target tools`, nowhere else |
| `scripts/` | Scan and build scripts: `explore_variants.py`, `tip_occurrences.py`, `build_replacements.py`, `verify_scans.py` |
| `private/` | Private inputs: the replacement list, the mailmap, the scan markers and a copy of the notes. Never copied into a repository |
| `logs-*.txt` | Output of npm ci, build, lint, format:check and test |

## Part A — Fresh copy

- `git clone --mirror https://github.com/Loic1363/LifeOS original.git`, then `git clone --no-local original.git rewrite`.
- **On GitHub:** 70 commits, all reachable from main. 39 refs:
  - `refs/heads/main`;
  - 12 annotated tags, `v0.1.0` to `v0.6.0`;
  - 26 `refs/pull/N/head`, for pull requests 1 to 26.

  No other branch exists on GitHub any more.
- **Main.** The mirror's main is `3e919cafda1508e098f46953711095be4978aef0`, equal to the working repository's `main` and `origin/main`.

### Findings before the rewrite

1. **Tagger address.** All 12 annotated tags carry the personal address as tagger. Report 0048 did not list this. The mailmap pass covers taggers, so they were rewritten too.
2. **The tip still held private lines.** 0049 reworded the lines in the files it listed, but copies of some of them remained in other files of the current tree:
   - `docs/specs/0006-ideas-life-modules.md` has the five lines that spec 0006 appended to `docs/ideas.md`: the notes' ideas L32, L36 and L47 to L49.
   - `docs/specs/0009-polish.md` has ideas L59.
   - `docs/specs/0019-learning-series-and-books.md` and `docs/reports/0019-learning-series-and-books.md` quote the sentence of ideas L40.

   So Part C.1 (0 hits) and Part C.2 (identical tree) could not both hold. I stopped and asked. The project lead chose to **replace everywhere, the tip included**.
3. **No other variants.** Every private line in the notes has a single historical wording, so exact-line replacement covers all of history.
4. **Clean areas.** The personal address appears in no file content. No commit or tag message holds any of the private markers.

## Part B — Rewrite

**Replacement list** (`private/replacements.txt`, 33 rules). It was built by `scripts/build_replacements.py` from `docs/private/notes.md` and the current tree:

- **29 line literals.** Each original line becomes its counterpart in the current tree, at the same line or at the shifted one (runbook 69, 70, 114 → 68, 69, 113). This includes the eight 0048 lines, although they were never committed.
- **1 removal.** The runbook's "Network" row (notes, runbook L15) has no counterpart in the current tree. It is removed together with its line break (see Deviation 2).
- **The instrument-practice sentence without its leading dash.** It becomes the reworded sentence, which covers the quotes in spec and report 0019.
- **The share folder name** becomes `share-folder`.
- **The personal address** in file content becomes the no-reply address. Nothing matched.
- **Skipped.** `### Nicotine` (ideas L58) is identical in the current tree, so no rule was made for it.

**Mailmap** (`private/mailmap`, 1 line). The personal address becomes `Loic1363 <197602981+Loic1363@users.noreply.github.com>`. It applies to author, committer and tagger.

**One pass**, in `rewrite`:

```
python -I ../tools/git_filter_repo.py --invert-paths --path docs/design/inspiration/ --path docs/design/references/0040-today-hero-source.png --replace-text ../private/replacements.txt --mailmap ../private/mailmap
```

**Result:**

- filter-repo reported "No filtering problems encountered".
- **No commit was pruned:** 70 commits before and after.
- **Refs:**
  - filter-repo moved the clone's `origin/main` to `main` and removed the `origin` remote.
  - The clone never had `refs/pull/*`.
  - 13 refs remain: `refs/heads/main` and the 12 tags.
- **Metadata unchanged.** These were compared commit by commit in topological order, and found identical:
  - commit messages, author and committer names, author and committer dates;
  - parent structure and order;
  - tag messages, tagger names and tagger dates.

## Part C — Verification

### C.1 Scans

`scripts/verify_scans.py` reads every object reachable from main and the tags with `git cat-file --batch` and prints counts only. Report 0048's scripts were not kept, so the scans were written again from 0048's description. Both repositories were scanned with the same script.

| Scan | Before (`original.git`) | After (`rewrite`) |
| --- | --- | --- |
| Objects reachable (commits / tags / blobs) | 6,342 (70 / 12 / 4,707) | 6,320 (70 / 12 / 4,689) |
| Personal address as author | 43 | **0** |
| Personal address as committer | 43 | **0** |
| Personal address as tagger or in a tag message | 12 | **0** |
| Personal address in a commit message or header | 43 | **0** |
| Personal address in file content | 0 | **0** |
| Moved images by path, entries in any commit's tree | 572 | **0** |
| Moved images by blob hash, reachable | 9 of 9 | **0** |
| Moved images by blob hash, present in the object store at all | 9 of 9 | **0** |
| Original lines of the notes (line × blob matches) | 221 | **0** |
| Share name, case-insensitive | 12 blobs | **0** |
| Network description (the device's network exposure: the ports row, the "Network" row and spec 0032's survey wording) | 10 blobs | **0** |
| Secret token formats (GitHub, Google/YouTube, AWS, DeepL, JWT, private key, Slack, bearer, cookie, Garmin OAuth secret) | 0 each | **0 each** |
| Real secrets among credential-shaped values | 0 | **0** |

**Neutral heading.** The original-lines scan leaves out one line: `### Nicotine`, which is unchanged in the current `docs/ideas.md`. It is in 21 blobs before and 20 after (see Deviation 3).

**How the credential-shaped values were classified.** The heuristic matches are the same before and after:

- 52 quoted or env-file assignments to password, secret, token or key names (27 not shaped like an obvious placeholder);
- 99 URLs with credentials (5 not shaped like an obvious placeholder);
- 12 high-entropy strings outside known contexts.

Each was classified by shape (length, character classes, entropy) and by source line, without printing values. They are:

- environment-variable names and header names;
- Garmin API paths and TVmaze image URLs in the test fixtures;
- kebab-case constants;
- the placeholder keys of the configuration tests and the fake Garmin key;
- the URL-encoded test database password, already classified in 0048.

None is a secret. The rewrite only removes text or replaces it with lines from the current tree, so it cannot add one.

### C.2 Tree of main

| | Commit | Tree |
| --- | --- | --- |
| Original main | `3e919ca` | `719ffc1b8dc72e8f0c9841fc0229a279029bb121` |
| Rewritten main | `5366b46` | `ed450d53f36344a1a551f2c25a673d2ce1fa29d8` |

`git diff --stat` between the two trees, run in `compare.git`:

```
 docs/reports/0019-learning-series-and-books.md |  2 +-
 docs/specs/0006-ideas-life-modules.md          | 10 +++++-----
 docs/specs/0009-polish.md                      |  2 +-
 docs/specs/0019-learning-series-and-books.md   |  2 +-
 4 files changed, 8 insertions(+), 8 deletions(-)
```

The changed lines are exactly the ones decided:

- spec 0006, lines 37, 41 and 49 to 51;
- spec 0009, line 88;
- spec 0019, line 66;
- report 0019, line 224.

Each now reads like its counterpart in the current `docs/ideas.md`. **Every other file is byte-identical.** This is not the identical tree that Part C.2 expects, and it was approved (see Deviation 1).

### C.3 Tags

Every tag is still annotated. Each one points to the rewritten commit of its original commit, as checked against filter-repo's `commit-map`.

| Tag | Original commit | Rewritten commit |
| --- | --- | --- |
| v0.1.0 | `654e259` | `e1e4584` |
| v0.2.0 | `1f21d85` | `a353447` |
| v0.2.1 | `ee6bdd8` | `ccad69e` |
| v0.2.2 | `0122363` | `efd4468` |
| v0.3.0 | `0b756f7` | `3dfaf30` |
| v0.3.1 | `695fddc` | `04ccd83` |
| v0.4.0 | `670d675` | `d4f53b4` |
| v0.4.1 | `597d121` | `4ecf887` |
| v0.4.2 | `978590f` | `da4a4a6` |
| v0.5.0 | `c56c07e` | `4910227` |
| v0.5.1 | `e6795bf` | `f6795e3` |
| v0.6.0 | `898f797` | `98017a3` |
| main | `3e919ca` | `5366b46` |

No later `v*` tag exists.

### C.4 Build and tests on the rewritten main

These ran in `rewrite`, once each. `DATABASE_URL` pointed to a target that cannot be reached and `TZ=Europe/Brussels` was set, as in CI (see Deviation 6).

| Check | Result |
| --- | --- |
| `npm ci` | passed |
| `npm run build` | passed (one Vite chunk-size notice, no error) |
| `npm run lint` | passed, no warning |
| `npm run format:check` | passed |
| `npm run test` | passed: contracts 441, api 4,363 (2 skipped), web 3,482, updater 202, release 18 |

These are the same counts as the final run of Task 0049. There are no screenshots, because no screen changed.

### C.5 Counts and sizes

| | Before | After |
| --- | --- | --- |
| Commits | 70 | 70 |
| Refs | 39: `main`, 12 tags, 26 `refs/pull/N/head` | 13: `main`, 12 tags |
| Objects in pack | 6,342 | 6,320 |
| Pack size | 99.88 MiB | 96.21 MiB |
| Repository folder | 100 MB (`original.git`) | 97 MB (`rewrite/.git`) |

`git fsck` on `rewrite` reports no problem. Its working tree is clean, and it has no remote.

## Deviations

1. **The rewritten main tree is not identical to the original.** The spec assumed the current tree was clean, but specs 0006 and 0009 and spec and report 0019 still held private lines. I asked, and the project lead chose to replace everywhere, the tip included. That waives rule 11 for those lines of specs 0006, 0009 and 0019 in every commit. **Consequence:** the rewritten main differs from the working repository's main in those 4 files. The working repository must be cloned again from the new repository after publication. It must never be pushed there, and every commit hash changes anyway.
2. **The network row was removed, not replaced by a neutral line.** The runbook's "Network" row has no counterpart in the current tree, which dropped it. Removing the row with its line break keeps every past version of the table valid and matches what the tree became. The ports row was replaced by its current counterpart.
3. **`### Nicotine` was left out of the list and of the zero check.** It is one of the notes' lines, but it is identical in the current tree and holds nothing private. Replacing it would have changed the current `docs/ideas.md`.
4. **One rule beyond the notes' lines: the instrument-practice sentence without its leading dash.** Spec and report 0019 quote it inside quotation marks, so the full-line rule did not reach them.
5. **The mailmap also rewrote the 12 tag objects.** Their tagger was the personal address. Tag messages and tagger dates are unchanged.
6. **Install and environment.**
   - The user's pip configuration forces `--user`. So git-filter-repo was installed with `PIP_USER=0 pip install --no-user --target tools`, into the rewrite folder only. The pip configuration was not changed.
   - `npm ci` needs `DATABASE_URL` for `prisma generate`, and a fresh checkout has no `.env`. I used a URL to port 1 with a non-existent database, so neither `lifeos` nor `lifeos_test` could be reached.
7. **Secret scans were rewritten.** The 0048 scan scripts were not kept. The new script covers the same families: token formats, assignments, credential URLs and high entropy. "0" for secrets means 0 token-format matches and 0 real secrets after classifying the heuristic matches, whose counts are listed above.
8. **Git commands.**
   - **In the working repository:** only `rev-parse`, `log`, `show` and `ls-files`.
   - **In the rewrite folder:** `clone` (once from GitHub, then from local paths), `fetch` between local repositories, `for-each-ref`, `rev-list`, `rev-parse`, `cat-file`, `ls-tree`, `log`, `diff`, `count-objects`, `fsck`, `tag -l`, `remote -v`, `status`, `stash list`, and filter-repo.
   - `original.git` and `compare.git` still have their `origin` remote: GitHub for the mirror, the local mirror for `compare.git`. Nothing was pushed from either.

## Proposals for later specs

1. **Other personal hints.** The notes list only the lines that 0049 reworded. Some documents still mention personal habits in passing:
   - the Learning pillar description in spec and report 0014;
   - the out-of-scope lists of specs 0007, 0015 and 0019.

   A small follow-up could reword them in a new commit. Proposal 2 of report 0049 (the 0041 percentages and the test inputs) is still open.
2. **Keep the scan.** Adapt `verify_scans.py`, without its private inputs, as the CI secret scan proposed in 0048.
3. **After publication.**
   - Delete the rewrite folder. It holds the private replacement list, the mailmap and the original history.
   - In the fresh clone, set `user.email` to the no-reply address.

## Handover — pushing the rewritten history to a new repository

> **Warning: disable GitHub Actions in the new repository before pushing anything.**
>
> Go to Settings → Actions → General → "Disable actions". Otherwise:
>
> - pushing the twelve old tags starts the release workflow on each `v*` tag;
> - pushing main starts CI.
>
> Keep Actions disabled until the tags are pushed. Enabling Actions later does not replay those pushes.

1. **Create the repository.** Create a new, **empty** repository on GitHub: no README, no licence, no `.gitignore`.
2. **Disable Actions** in it, as described above.
3. **Push main and the tags only.** In PowerShell, replace `<new-repository>` with the new repository's name:

```powershell
cd "C:\Users\FlowUP\vscode_project\LifeOS\05. REWRITE\rewrite"
git for-each-ref --format="%(refname)"
git remote add origin https://github.com/Loic1363/<new-repository>.git
git push origin refs/heads/main:refs/heads/main
git push origin "refs/tags/v*:refs/tags/v*"
git ls-remote origin
```

**What to check:**

- `git for-each-ref` must list exactly `refs/heads/main` and the 12 tags before you push.
- `git ls-remote origin` must list `HEAD`, `refs/heads/main` and the 12 tags. The 12 tag lines and their 12 `^{}` lines carry the commits in the table above.

**Never** push from `original.git`, which is a mirror of the old history, or from the working repository `04. SRC`.

## Correction

The correction was applied in the rewrite folder only, under the exceptions of Task 0050. Nothing was pushed. The working repository changed only in its ignored `docs/private/notes.md`, this report and the spec, to which the correction is appended verbatim. Its main is still `3e919ca`.

**Scope.** I swept the whole tree again for drinks, nicotine, music practice, language level and health. The hits fell into two tiers:

- concrete personal facts;
- product context written as the project lead's own habits.

The project lead chose **Tier 1 only**. That includes the two ADR lines that carry a Tier 1 fact. The product-context sentences, which say the user learns English, trains at home or follows his weight, are unchanged. So are the demo series name, product feature labels and the nicotine module name.

**Lines reworded** (28 lines in 15 files; line numbers in the tree before the correction):

| File | Lines | Now |
| --- | --- | --- |
| `docs/specs/0007-weekly-recap-and-charts.md` | 26, 86, 102 | The weekly recap described without the project lead's own habits; a usual drink; drink brands |
| `docs/decisions/ADR-0011-charts-and-weight-plan.md` | 12 | A usual drink |
| `docs/specs/0014-evolution-score.md` | 44 | Learning described as English, reading, instrument practice |
| `docs/reports/0014-evolution-score.md` | 90 | Same |
| `docs/specs/0015-alcohol-in-drinks.md` | 71, 92 | Written about people in general; drink brands |
| `docs/decisions/ADR-0017-alcohol-goals.md` | 6 | Written about people in general |
| `docs/specs/0019-learning-series-and-books.md` | 25, 58, 100 | What Learning covers, without a named show; instrument practice |
| `docs/specs/0024-gym.md` | 25 | The target routine, with a dumbbell load that grows over time instead of the lead's own loads |
| `docs/specs/0026-chart-insights.md` | 24 | The example without the real sleep score |
| `docs/reports/0006-ideas-life-modules.md` | 9 | The drinks section's current heading |
| `docs/reports/0046-calendar-routines.md` | 154, 155, 161 | Another example routine name, of the same length, so the table stays aligned |
| `docs/reports/0048-public-audit.md` | 42, 131 to 135 | B1d names the habits by location only |
| `docs/reports/0049-clean-tree.md` | 109, 125 | Music practice; the drinks section |
| `docs/specs/0049-clean-tree.md` | 69 | The drinks section |
| `apps/web/src/features/learning/learning-entry.test.tsx` | 342 | The absence check uses the new wording |

The 28 original lines are in `docs/private/notes.md` under "Correction of Task 0050". Each has a single wording across history.

**Second pass.**

- Command, in `rewrite`: `python -I ../tools/git_filter_repo.py --force --replace-text ../private/replacements-0050c.txt`. The rule list has 26 rules, because two spec lines are identical to their ADR copies.
- Result: "No filtering problems encountered". 70 commits, none pruned. 13 refs. No remote. Clean working tree.
- Commit messages, identities, dates, parents and order are identical to the original after the mailmap. So are the tag messages and tagger dates.
- Pack: 6,320 objects, 96.21 MiB.

**Scans.** I reran `verify_scans.py` with the 59 original lines of the notes. Every scan is **0**: the address in all four places, the moved images by path and by blob, the original lines, the share name, the network description, and the ten token formats. The original-lines check found 264 matches in the original history. The credential-shaped values are the same set already classified. No line of the rewritten history contains any of the Tier 1 topic words.

**Tree of main against the original main.** The rewritten tree is `b78ed60`. It differs from the original main in 18 files, 36 lines:

- **The first pass:** specs 0006 and 0009, spec and report 0019.
- **This correction:**
  - `apps/web/src/features/learning/learning-entry.test.tsx`;
  - `docs/decisions/ADR-0011-charts-and-weight-plan.md` and `ADR-0017-alcohol-goals.md`;
  - reports 0006, 0014, 0046, 0048 and 0049;
  - specs 0007, 0014, 0015, 0024, 0026 and 0049.

**Tags.** These replace the table in C.3. filter-repo's `commit-map` now maps the original hashes directly to the final ones, and every tag and main match it.

| Tag | Original | Rewritten |
| --- | --- | --- |
| v0.1.0 | `654e259` | `916aa24` |
| v0.2.0 | `1f21d85` | `ace0c85` |
| v0.2.1 | `ee6bdd8` | `cc01d64` |
| v0.2.2 | `0122363` | `df5a3f1` |
| v0.3.0 | `0b756f7` | `435037b` |
| v0.3.1 | `695fddc` | `65bab1f` |
| v0.4.0 | `670d675` | `d11c763` |
| v0.4.1 | `597d121` | `85d8ebe` |
| v0.4.2 | `978590f` | `201b8f8` |
| v0.5.0 | `c56c07e` | `ab917f0` |
| v0.5.1 | `e6795bf` | `c8b9905` |
| v0.6.0 | `898f797` | `4a3d1ff` |
| main | `3e919ca` | `eece929` |

**Tests on the rewritten main.**

- `npm run test` passed: contracts 441, api 4,363 (2 skipped), web 3,482, updater 202, release 18.
- `prettier --check` on the 18 changed files also passed.

**Handover.** The push commands above are unchanged. `git ls-remote origin` must now show the commits of this section's table.
