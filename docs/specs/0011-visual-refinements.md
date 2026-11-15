# Task 0011 — Visual refinements and entry panel redesign

## Mode
Plan first. Read the files listed in Context and look at the two target images, then present and stop:
1. Your choices as a numbered list, one decision per item: area markers, typography change, status headline, entry panel layout and components, goals panel, style guide, phases, tests, screenshots.
2. Your questions as a separate numbered list.
Do not write any file before the plan is approved. A missing or unexpected prerequisite never stops the task: report it and continue.

## Standing rules
1. Never run any git command, never create Git hooks.
2. No comments in code or hand-written config files. Logging and prints are allowed. Code explains itself through naming and structure.
3. Never mention the tools used to produce the code, anywhere in the repository. Never create instruction files addressed to development tools.
4. Implement only what this spec asks. Put extras under "Proposals for later specs".
5. No new dependency unless this spec allows it. Never install system-wide software.
6. If the spec is ambiguous, take the most conservative option and report it. Stop and ask when architecture is affected.
7. Never create or edit ADRs on your own. Significant uncovered choices go under "Deviations".
8. Professional layered architecture as described in docs/architecture.md. A layer only depends on layers below it. Typed code, small modules, intention-revealing names, tests for every public behavior.
9. All visual styling lives in the style layer (design tokens). Components never hardcode colors, fonts or sizes.
10. Build, test and run before reporting. Report real results. UI tasks include desktop and mobile screenshots.
11. docs/specs/ holds every task exactly as received: complete, verbatim, never summarized or shortened. docs/reports/ holds your reports. docs/decisions/ holds ADRs, created only when a spec dictates them and recorded verbatim.
12. For any task with several phases, maintain docs/reports/NNNN-progress.md (NNNN is the task number). Update it as the last action of each phase, before starting the next one: completed phases, current test counts, files touched, and the exact next step, precise enough to resume from it and the spec alone after a context reset. Fold it into the final report and delete it at the end.

## Context
Reports 0009 and 0010 are accepted. Read first: docs/architecture.md, docs/design/visual-reference.md, docs/decisions/, specs and reports 0005, 0007 and 0009, and the two target images the project lead approved:
- docs/design/target/today-layout.png: the future Today page. Not built in this task (it needs Garmin data, the evolution score and milestones), but it sets the visual language applied here: colour squares as area markers, one typeface, no monospace.
- docs/design/target/entry-panel.png: the daily entry panel to build in this task. Read its text column too.
If either file is missing, stop and ask.

The development database holds demo data; never modify it. Use the test database for live checks.

## Allowed dependencies
Remove @fontsource/ibm-plex-mono. No new dependency.

## Part A — Area markers
- Area glyphs become small solid rounded squares in the area accent colour, as in both target images: sidebar rows, page headers, day cards, KPI labels, panel section headings, legends. Sizes and radius are tokens.
- Solar icons stay for navigation, controls and the state ghost. Neutral sections without an area (Mood and energy, Memo) use a neutral grey square.
- The favicon and the brand mark are unchanged.

## Part B — One typeface
- IBM Plex Mono is removed everywhere: section labels ("Areas", "Others", "This week", "Day", "Next milestone"…), chart axes and tick labels, style guide labels, badges.
- Section labels use Onest, small, weight 500, muted, sentence case, as in the target images. Chart ticks use Onest with tabular figures.
- Update docs/design/visual-reference.md: in the "Typography" section, replace its text with exactly: "All text uses Onest. Small section labels use Onest at a small size, weight 500, in the muted text colour. Numbers that line up use tabular figures. The exact sizes are design tokens (ADR-0012, ADR-0014)." In the "Icons" section, replace its text with exactly: "Areas are marked by small solid rounded squares in the area accent colour. Navigation and controls use Solar Linear icons in neutral colours (ADR-0008, ADR-0014)." Then append a section "## Target layouts" listing the two target images with one sentence each.

## Part C — Status headline (Body page)
The status card headline combines where the latest weight is (the corridor) and where the trend leads (the projection):
| Corridor position | Trend position | Headline | Tone |
|---|---|---|---|
| inside | ahead or on track | On track | positive |
| inside | behind | Slowing down | neutral |
| above the slow curve | ahead or on track | Catching up | neutral |
| above the slow curve | behind | Behind plan | negative |
| below the fast curve | any | Faster than planned | neutral |
| any | no trend | Not enough data | neutral |
Without a plan, keep "No weight plan". The tone colours the headline subtly through tokens. Domain or web logic as you propose, with tests for every row.

## Part D — Entry panel redesign
Rebuild the daily entry panel after docs/design/target/entry-panel.png. Keep every behaviour of Task 0005: autosave, save status, field errors, focus trap, Escape, keyboard, + and − keys, grouped servings, previous and next day.
- Header: previous arrow, the date ("Fri 13 Nov") with "Today" or the weekday distance under it, next arrow, the save status, close.
- Each section is a card with its square, its title and a one-line summary on the right ("2 L water · 4 cups · 99 cl beer"; "Last weigh-in Thu · 101.2 kg").
- Body: a large weight field with "kg" and the difference from the previous weigh-in beside it.
- Drinks: two groups, "Every day" (water, coffee, soda) and "Alcohol" (beer, wine, spirits), as tiles two per row. A tile shows the name, the day's total under it (total only, never a calculation: "99 cl", "2 L", "4 cups"; nothing when zero), the counter, and a row of size pills showing the serving size added by + (water 25 cl, soda 33/25 cl, beer 50/33/25 cl, wine 12.5 cl, spirits 4 cl; coffee has none). A tile with a quantity takes the drinks tint. The ABV of alcoholic drinks is a small underlined value at the right of the pill row, edited in place on click. Servings with a different ABV still appear inside the tile.
- Under the alcohol tiles, a line with today's units and kilocalories, and this week's units against the weekly limit.
- Evening: a segmented control "Went out" / "Stayed in" (unanswered by default, clearing as before), then the description, and Start and End fields; "ends next day" shown as before.
- "How do you feel?": Mood and Energy as five large buttons each, with "Low" and "High" under the scale; selecting the active value again clears it.
- Memo card.
- Footer: "Changes save automatically" and a black "Done" button that closes the panel after flushing.
- The typical day of Task 0005 must still take at most 10 interactions; recount and list them.

## Part E — Goals panel
Apply the same card structure and controls to the goals panel, so both panels look like one family.

## Part F — Style guide
Update every affected section; add the area markers, the new tiles and the headline tones.

## ADR to record verbatim
In docs/decisions/ADR-0008-icon-family.md, replace the status line with exactly: "Status: Accepted. Area glyphs are superseded by ADR-0014." In docs/decisions/ADR-0012-typeface.md, replace the status line with exactly: "Status: Accepted. The monospace label typeface is superseded by ADR-0014." Change nothing else in those files.

docs/decisions/ADR-0014-area-markers-and-single-typeface.md:
--- BEGIN ADR-0014 ---
# ADR-0014 — Area markers and a single typeface

Status: Accepted

## Context
The project lead approved two target images for the Today page and the daily entry panel. They mark areas with small coloured squares instead of icons and use one typeface throughout. He found the monospace labels and the area icons less clean than this.

## Decision
Areas are marked by small solid rounded squares in their accent colour. Solar icons remain for navigation, controls and state illustrations. All text uses Onest, including section labels and chart labels; IBM Plex Mono is removed. Panels are built from cards with a coloured square, a title and a one-line summary.

## Consequences
The interface reads calmer and more uniform. Area recognition relies on colour and label together. Every screen and the style guide are updated.
--- END ADR-0014 ---

## Acceptance criteria
- [ ] Plan approved before implementation; the progress file is maintained as rule 12 states and deleted at the end.
- [ ] npm run build, lint, format:check, test and test:integration succeed; test counts reported.
- [ ] No IBM Plex Mono and no monospace font family anywhere in apps/web (checked by search and by a test on the tokens).
- [ ] No area icon component left in use; area squares everywhere listed in Part A.
- [ ] Every row of the headline table tested.
- [ ] The typical day still takes at most 10 interactions; listed.
- [ ] Screenshots stored next to the report: the entry panel at 1920×1080 with a filled day and with an empty day, the goals panel, Today and Body at 1920×1080, the entry panel at 390×844; plus a side-by-side comparison of the entry panel with docs/design/target/entry-panel.png.
- [ ] Style guide updated; the style-literal guard passes.
- [ ] visual-reference.md, ADR-0008 and ADR-0012 status lines, and ADR-0014 match their text exactly.
- [ ] No comments in hand-written files, no Git command, no dependency change other than the removal, no instruction file addressed to development tools, no file mentioning the tools used to produce the code.

## Out of scope
The Today layout of the target image, Garmin data, evolution score, milestones, dark theme.

## Final instruction
Save this specification verbatim as docs/specs/0011-visual-refinements.md (with any correction or plan approval appended verbatim) and your report as docs/reports/0011-visual-refinements.md (Report 0011 — Visual refinements and entry panel redesign: Status / Results / Commands / Changes / Deviations / Proposals for later specs / Open questions). Print the full report at the end. Leave the database containers running.

---

## Plan approval, received verbatim

Plan approved with the following answers.

1. Yes: rename the two images to docs/design/target/today-layout.png and docs/design/target/entry-panel.png (English names, ADR-0001), and reference those names everywhere.
2. Follow the spec: Onest everywhere, no monospace. Where the Today image still shows a monospace face, it is a leftover of an earlier draft; the spec text wins.
3. Yes: the first matching row wins, so below the fast curve with no trend reads "Faster than planned".
4. Option (b): add alcoholicKcal (kilocalories from servings containing alcohol) to the day totals in the API domain and contracts, rounded like other kilocalories, with tests and the agreement test updated. The alcohol line shows that figure.
5. Yes: "Today", "Yesterday", then "N days ago".
6. Align them too. In visual-reference.md, in the "Layout" section replace "monospace label" with "small Onest label in the muted colour", and in the "Cards" section replace "the area glyph" with "the area square". Record both under Deviations; change nothing else beyond the replacements of the spec.

Proceed phase by phase, updating docs/reports/0011-progress.md as the last action of each phase, then verify, write the report, and print it in full.
