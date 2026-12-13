# Report 0052 — Small fixes: demo profile name, release note links, stale references

## Summary

Complete. Both demo data sets name the profile "Alex". Release notes now link to each report at its tag on GitHub, while `CHANGELOG.md` keeps relative links. The three stale references from report 0047 are fixed. Build, lint, format:check, test and test:integration pass. No git or gh command was run, and no database other than `lifeos_test` was written.

## Part A — Demo profile name

- New `apps/api/src/application/demo/demo-profile.ts`: `DEMO_PROFILE` is named "Alex", with no birth date and no height.
- `DemoData` now carries a `profile`. `generateDemoData` (db:seed) and `generatePreviewData` (preview) both set it to `DEMO_PROFILE`. `DemoDataSeeding.replaceEverythingWith` saves `demo.profile` where it used to save `INITIAL_PROFILE`.
- Unchanged: `INITIAL_PROFILE` and `INITIAL_DISPLAY_NAME`, which are still the default for new installations (out of scope), the migration that creates the profile row, and the repository fallback. An existing installation only gets "Alex" if someone runs db:seed or the preview loader on it, and both of those already replaced its profile before this task.
- Tests:
  - db:seed set: the generator names the profile "Alex", and the domain rules accept it. The seeding test now expects "Alex" after it replaces another name.
  - Preview set: the preview data names the profile "Alex", and seeding it over "Somebody else" stores "Alex".
  - The three hand-built `DemoData` objects in the summary tests now include the profile.

## Part B — Release note links

- `tools/release/src/changelog.ts` has two new functions:
  - `withAbsoluteReportLinks(body, repository, version)` turns each `](docs/reports/<file>)` into `](https://github.com/<repository>/blob/v<version>/docs/reports/<file>)`.
  - `releaseRepository(environment)` returns `GITHUB_REPOSITORY`. If that variable is missing or blank, it returns `FALLBACK_REPOSITORY`, which is `Loic1363/LifeOS`.
- `changelog-section.ts` applies them to the section body only. `--date` is unchanged. `sectionOf` and `withSection`, which write `CHANGELOG.md`, are unchanged. The workflow already runs the reader on GitHub Actions, where `GITHUB_REPOSITORY` is set, so `release.yml` needed no change.
- Five new tests cover: absolute links at the tag, a body without links left as it is, relative links kept in the changelog, the repository taken from the environment, and the fallback when the variable is missing or blank. The release tool now has 23 tests.
- Real run (`node tools/release/src/changelog-section.ts 0.6.0`, no variable set):
  `- 0046 — Calendar and routines: … ([report](https://github.com/Loic1363/LifeOS/blob/v0.6.0/docs/reports/0046-calendar-routines.md))`.
  With `GITHUB_REPOSITORY=someone/fork` and `v0.4.2`, both 0.4.2 links point to `someone/fork/blob/v0.4.2/…`.

**Notes of the next release.** The highest report in the changelog is 0046, so the next `npm run release` will list reports 0047 to 0052. The version is not chosen yet; with `X.Y.Z` standing for it, the published notes will read:

```markdown
- 0047 — A professional README and a documentation index ([report](https://github.com/Loic1363/LifeOS/blob/vX.Y.Z/docs/reports/0047-professional-readme.md))
- 0048 — Audit before making the repository public ([report](https://github.com/Loic1363/LifeOS/blob/vX.Y.Z/docs/reports/0048-public-audit.md))
- 0049 — Clean the current tree before publication ([report](https://github.com/Loic1363/LifeOS/blob/vX.Y.Z/docs/reports/0049-clean-tree.md))
- 0050 — History rewrite into a clean copy ([report](https://github.com/Loic1363/LifeOS/blob/vX.Y.Z/docs/reports/0050-history-rewrite.md))
- 0051 — Prepare the recreation of the GitHub releases ([report](https://github.com/Loic1363/LifeOS/blob/vX.Y.Z/docs/reports/0051-recreate-releases.md))
- 0052 — Small fixes: demo profile name, release note links, stale references ([report](https://github.com/Loic1363/LifeOS/blob/vX.Y.Z/docs/reports/0052-small-fixes.md))
```

## Part C — Stale references

- `docs/architecture.md`: Files setup now points to `docs/features.md`, "Files". The plans routes now point to `docs/features.md`, "Routines", where the route table lives.
- ADR-0008: "The credit appears in README.md." now reads "The credit appears in [docs/credits.md](../credits.md)." This is the one line the project lead approved.
- `docs/ideas.md`: the CI badge idea now ends with "Done in Task 0047." The badge is the first item on line 3 of `README.md`.
- **Search.** I searched every text file of the working tree outside `node_modules`, `docs/specs/`, `docs/reports/` and `CHANGELOG.md` for "README", case ignored. Specs, reports and the changelog are historical records. Besides the Files test fixtures named `readme.txt` or `README`, 3 references remain, all valid: the CI badge idea that is now done, the latest-version badge idea (a future badge, not a section), and the `docs/README.md` link in `README.md`. A search for `README.md#`, `README.md`, "…" and "the README" found nothing. **0 stale references are left.**

## Verification

| Check | Result |
| --- | --- |
| `npm run build` | passes |
| `npm run lint` | passes |
| `npm run format:check` | passes (see Deviation 1) |
| `npm test` | contracts 441, api 4366 (+2 skipped), web 3482, updater 202, release 23: all pass |
| `npm run test:integration` | 36 files, 403 tests pass, `Database target: host 127.0.0.1:5432, database lifeos_test` |

Nothing was listening on 4000 or 5173 before the build. No screen changed apart from the profile name in demo data, so I took no screenshots.

## Deviations

1. `format:check` failed on `README.md` before this task: it had a doubled blank line and no final newline, from the recent README edits. I ran Prettier on it so that acceptance criterion 4 passes. The text is unchanged.
2. The spec does not say how to mark an idea as done, and `docs/ideas.md` has no convention for it. I kept the line and added "Done in Task 0047." to it, without deleting it.

## Proposals for later specs

1. `docs/ideas.md` still lists "Absolute links to the task reports in the release notes." Part B delivers it. I left it as it is because the spec names only the CI badge idea.
2. The style guide shows `<UserChip name="Loïc" />` (`apps/web/src/features/style-guide/ComponentSection.tsx`). It could use a fictional name too, together with the default profile name of new installations.

## Files

New: `apps/api/src/application/demo/demo-profile.ts`, `docs/specs/0052-small-fixes.md`, this report.
Changed: `apps/api/src/application/demo/generate-demo-data.ts`, `demo-data-seeding.ts` and the specs `generate-demo-data.spec.ts`, `demo-data-seeding.spec.ts` and `demo-data-summary.spec.ts`, `apps/api/scripts/preview/demo/preview-demo-data.ts` and its spec, `tools/release/src/changelog.ts`, `changelog-section.ts` and `release.spec.ts`, `docs/architecture.md`, `docs/decisions/ADR-0008-icon-family.md`, `docs/ideas.md`, `README.md` (formatting only).
