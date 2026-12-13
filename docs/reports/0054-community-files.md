# Report 0054 — Community files

## Summary

Complete. The four root files, the two issue forms, the issue chooser configuration and the pull request template exist. The YAML files parse and have the structure of GitHub issue forms. `npm run format:check` passes. Deviation 1: one line was added to `.prettierignore` so that the check can pass without touching `CODE_OF_CONDUCT.md`. `docs/README.md` has a new Community group. `README.md`, `CODE_OF_CONDUCT.md`, the application code and the repository settings were not changed. No git or gh command was run.

## Files

| File | Change |
| --- | --- |
| `SECURITY.md` | New: supported version (latest release only), private reporting through the Security tab, what to include, what to expect, scope with a pointer to the README warning |
| `CONTRIBUTING.md` | New: the contribution policy, bug reports and ideas through the forms, setup, the five checks, the rules of the code in short, one change per pull request, GPL-3.0-or-later, links to the code of conduct and the security policy |
| `ACCESSIBILITY.md` | New: keyboard, visible focus, reduced motion, contrast, phone layouts, known limits, how to report |
| `.github/ISSUE_TEMPLATE/bug_report.yml` | New issue form "Bug report": version, what happened, expected, steps, optional screenshots |
| `.github/ISSUE_TEMPLATE/feature_request.yml` | New issue form "Idea": the need, the proposal, optional alternatives |
| `.github/ISSUE_TEMPLATE/config.yml` | New: blank issues disabled; a contact link to `security/advisories/new` |
| `.github/pull_request_template.md` | New: linked issue, what changed, the five checks as a checklist, screenshots for interface changes |
| `docs/README.md` | New "Community" group, after Getting started, linking the four root files |
| `.prettierignore` | Added `/CODE_OF_CONDUCT.md` (Deviation 1) |
| `docs/specs/0054-community-files.md` | The spec, verbatim |

## Verification

- **YAML.** I parsed the three files with PyYAML 6.0.3, which was already on the computer. The script was kept outside the repository. For each form it checked the name, the description, a non-empty body, a known type for each element, a label for each field, unique ids, and options for a dropdown. For `config.yml` it checked that `blank_issues_enabled` is `false` and that each contact link has a name, a URL and an about line. Result: all three pass.
- **Formatting.** `npm run format:check`: "All matched files use Prettier code style!"
- **Links.** Every relative link of the four changed Markdown files resolves to a file of the repository.
- **Not run.** Build, lint, the unit tests and the integration tests: no code, test or lint configuration changed, and the acceptance criteria name format:check only. There are no screenshots, because the interface did not change.

## Evidence for ACCESSIBILITY.md

Paths are under `apps/web/src`.

| Statement | Backed by |
| --- | --- |
| Menus, lists and suggestion pickers move with the arrows; menus with Home and End; Enter chooses, Escape closes | `ui/MoreMenu/MoreMenu.test.tsx` ("moves through its entries with the arrow keys, Home and End", "closes on Escape…"); `ui/UserMenu/UserMenu.test.tsx` ("moves through its rows with the arrows, Home and End"); `ui/explorer-controls.test.tsx` ("moves with the arrows, Home and End"); `ui/controls.test.tsx` ("moves through the options with the arrows and closes with Escape"); `ui/learning-controls.test.tsx` ("…selects with Enter"); `ui/NamesField/NamesField.test.tsx` ("…accepts with Enter") |
| Panels and dialogs take the focus, keep Tab and Shift+Tab inside, close with Escape and give the focus back | `ui/overlay/use-modal-focus.ts`, shared by `Dialog`, `BottomSheet` and `FullScreenViewer`; `ui/files-controls.test.tsx` ("opens as a dialog … and keeps the focus inside", "closes on Escape … back on what opened it"); `ui/SidePanel/SidePanel.test.tsx` ("moves focus inside when it opens", "wraps Tab…", "wraps Shift+Tab…", "closes with Escape and returns focus to the trigger"); `features/rewards/RewardsProvider.test.tsx` ("holds the focus while it is open") |
| Daily entry: + and - on a focused row; Escape closes and gives the focus back to the card | `features/daily-entry/EntryPanel.test.tsx` ("adds and removes with the + and - keys on a focused row", "closes with Escape and returns focus to Log day", "returns focus to the card it was opened from") |
| Chart points and bars reached with the arrow keys, with date and value | `ui/charts/charts.test.tsx` ("reaches every point with the keyboard and shows its date and value", "has a title, a summary and bars reachable with the keyboard") |
| Files from the keyboard | `app/files.test.tsx` ("moves the focus with the arrows, checks with Space and extends with Shift", "opens the focused item with Enter…", "deletes what is checked with Delete…", "renames the focused item with F2…", "cuts, copies and pastes with the keyboard…", "opens with the menu key on the focused item…") |
| Navigation drawer closes with Escape | `ui/AppShell/AppShell.test.tsx` ("closes the drawer on Escape") |
| Focus outline from one rule, in the focus ring colour | `style/global.css` (`:focus-visible` with `--border-focus` and `--color-focus-ring`) |
| Outline moved to the whole card or row | `ui/EntryCard/EntryCard.module.css`, `features/learning/videos.module.css`, `features/learning/vocabulary.module.css`, `features/today/source/source-hero.module.css` (`:has(… :focus-visible)`) |
| Focus ring part of the contrast checks | `style/theme-contrast.ts` (mark pair "focus ring" on every surface) |
| Every animation and transition runs in no time | `style/global.css` (`@media (prefers-reduced-motion: reduce)`) |
| Count-up at once, rings at their share, no Today entrance | `ui/motion/use-count-up.ts` and its test ("shows the value at once under reduced motion…"); `features/today/source/source-today.test.tsx` ("neither counts up nor fills under reduced motion…", "draws each ring at its own share under reduced motion"); `features/today/entrance.ts` (`prefersReducedMotion`) |
| Pixel character on one still frame | `ui/PixelCharacter/PixelCharacter.tsx`; its test "rests on one still frame under reduced motion" |
| Reward card at once, chest open, final figures | `features/rewards/RewardsProvider.test.tsx` ("shows the card at once, the chest open and the figures final") |
| Two themes, Default and Default Dark | `style/themes/default.ts`, `style/themes/default-dark.ts` |
| Text at 4.5 : 1, marks at 3 : 1, for every registered theme | `style/themes.test.ts` ("keeps every text at 4.5 : 1 or more…", "keeps every colour square, chart mark and icon at 3 : 1 or more"), over the pairs of `style/theme-contrast.ts` |
| Drawer below 768 px, "Open navigation" | `style/tokens/scale.ts` (`breakpointsPx.narrow: 768`); `ui/AppShell/AppShell.test.tsx` ("hides the sidebar behind a drawer button") |
| Side panels fill the screen | `ui/SidePanel/SidePanel.test.tsx` ("fills the screen over a scrim on a narrow screen") |
| Narrow layouts of pages | `app/routes.test.tsx` ("opens on the month on a narrow screen, with a day listed under it"); `features/learning/learning-series.test.tsx` ("is a list with small covers on a narrow screen"); `features/learning/learning-vocabulary-pages.test.tsx` ("stacks the word rows in a single column at 390 px") |
| Known limit: five marks, ten pairs below 3 : 1 in Default; none in Default Dark | `style/themes.test.ts` (`DEFAULT_MARKS_BELOW_THREE_TO_ONE`, and `id === "default" ? … : []`) |
| Known limit: no automated audit | No audit package in any `package.json`, and no audit step in `.github/workflows/ci.yml` |
| Known limit: English only | `apps/web/index.html` (`lang="en"`); ADR-0001 |

## Deviations

1. **`CODE_OF_CONDUCT.md` excluded from Prettier.** `npm run format:check` failed on that file: Prettier would write its list markers `*` as `-`, on 11 lines. The spec forbids changing the file and also requires the check to pass. I took the conservative option and added `/CODE_OF_CONDUCT.md` to `.prettierignore`, so the file stays exactly as the lead added it. The same failure applies to `main` as it is today, so the CI job fails there until this change is merged. The alternative is to let Prettier reformat the file and drop the ignore line, if the lead prefers.
2. **Label of the idea form.** The form uses the `enhancement` label, one of GitHub's default labels, rather than a new `idea` label, because labels are repository settings. The bug form uses the default `bug` label.

## Proposals for later specs

- Add an automated accessibility check of the main pages to the tests.
- Check LifeOS with a screen reader and record the results in `ACCESSIBILITY.md`.
- Add a skip link to the main content.
- Ask in the bug form where LifeOS runs: the Raspberry Pi, the local preview or a development setup.
