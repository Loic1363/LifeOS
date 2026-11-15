# Task 0003 — Design system and style guide

## Mode
Plan first. Read the files listed in Context, then present and stop:
1. Your choices as a numbered list, one decision per item: token names and values, type scale, spacing scale, radii, how tokens reach CSS, the component list with their props, the area glyphs, the sidebar behavior on narrow screens, the tests, the screenshots.
2. Your questions as a separate numbered list.
Do not write any file before the plan is approved. The approval will answer your items and questions by number. A missing or unexpected prerequisite never stops the task: report it and continue.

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

## Context
Report 0002 is accepted. Its open questions are answered: the blocked install scripts stay as they are, and the npm audit findings (minimatch, reached only through lint tools) are accepted until upstream ships a fix. No action on either.

Read first: docs/architecture.md, docs/design/visual-reference.md, every file in docs/design/inspiration/ (look at the images; the video shows the chart style), docs/decisions/.

Beauty is the first priority of this product. docs/design/inspiration/primary-areas-calendar.png is the model to reproduce as faithfully as possible: the sidebar with its colored areas, the light surfaces, the hairlines, the tinted cards with an accent edge, the pill selectors, the single black primary button. LifeOS is a life tracker, not a calendar. A generic dashboard look is a failure of this task.

This task builds the design system in the web style and ui layers, and a style guide page that shows it. No real data, no chart, no API change.

## Allowed dependencies (web workspace only)
@fontsource/plus-jakarta-sans, @fontsource/ibm-plex-mono, @phosphor-icons/react, react-router. Current stable versions, pinned exactly. Anything else requires stopping and asking.

## Part A — Tokens (apps/web/src/style)
- Tokens are defined once, in TypeScript, as typed objects. A light theme maps them to CSS custom properties on the document root. The structure must allow adding a dark theme later by adding one theme object, without touching components. The dark theme itself is out of scope.
- Components style themselves with CSS Modules that only reference var(--…) custom properties. No color, font, size, radius, shadow or spacing literal outside the style layer.
- Typography: Plus Jakarta Sans for all text; IBM Plex Mono only for small muted section labels, as "Areas" in the reference. Fonts are self-hosted through the fontsource packages, with only the weights actually used. Numbers in KPIs and tables use tabular figures if the font supports them; report whether it does.
- Type scale: body text 13 to 14 px, as dense as the reference. Propose the full scale in the plan.
- Spacing on a 4 px grid. Small radii (about 6 to 8 px). No shadows on cards; hairline borders instead.
- Neutrals, starting from the values sampled in visual-reference.md: sidebar #f7f7f7, top bar #fafafa, canvas #fcfbfc, raised surfaces #ffffff, hairlines between #eeeeee and #f6f6f6. Text colors: primary near black, secondary and muted grays, each meeting WCAG AA contrast (4.5:1) on every surface it is used on.
- Primary action: near-black background, white text.
- Hatched surface token for empty or missing data, a very light diagonal pattern as in the reference.
- Area tokens. Each area has accent (glyph, small marks), edge (3 px card edge, link text) and tint (card background):

| Area | Content | Accent | Edge | Tint |
|---|---|---|---|---|
| body | weight | #ef6818 | #d25917 | #fdf6ed |
| sleep | sleep | #664af8 | #5541ba | #f3f1ff |
| activity | steps, running | #139c7e | #168677 | #f1fdf9 |
| heart | heart rate | #bf59c6 | #9d37a4 | #faf2fc |
| drinks | water, coffee, alcohol | #136cb2 | #076dc3 | #eef8fe |
| social | evenings out | #f20575 | #bf196a | #fdf0f7 |

  Edge colors are used for link text on their tint: if one fails 4.5:1 on its tint, darken it minimally and report the original and adjusted values.
- Chart tokens, defined now and used later: thin neutral line, neutral bar, emphasized bar (dark), dashed marker, gridline. They follow inspiration/life-goals.mp4.
- Date and time formats: 24-hour time ("14:00"); dates as "Wed 11 Nov", short dates as "11/11/2026". Provide them as formatting functions in the style layer, with tests.

## Part B — Components (apps/web/src/ui)
Presentational only, typed props, no data fetching. Each reproduces the reference as closely as possible:
- AppShell: sidebar, top bar, content area.
- Sidebar, SidebarSection (mono label), SidebarItem (glyph, label, optional count, active state), SidebarAddItem (muted "+ Add …" row).
- AreaGlyph: a small solid Phosphor icon in the area accent. Choose one fitting icon per area from Phosphor and list them in the plan.
- Button: primary (black) and secondary; IconButton.
- PillSelect: a pill with an icon, a value and a chevron; a joined group of pills, as "This weekday | Aug 2 - Aug 6, 2026" in the reference. Presentational: it shows a value and reports clicks.
- SegmentedControl, as the period switch in the video.
- SearchField, UserChip.
- EntryCard: tint background, edge, title, secondary line, glyph top right, optional link.
- KpiCard: label, large number, unit, delta badge against the previous period (positive, negative, neutral).
- Narrow screens (below 768 px): the sidebar becomes a drawer opened from an icon button in the top bar. Entry from a phone is not a goal, but nothing may overflow or overlap.

## Part C — Style guide page
- react-router with two routes: "/" renders the AppShell with an empty content area, "/style-guide" renders the style guide inside the AppShell.
- The sidebar shows the section "Areas" with the six areas (Body, Sleep, Activity, Heart, Drinks, Social) and a muted "+ Add area" row, then the section "Others" with "Style guide" (active on its route) and "Settings" (not functional).
- The style guide shows: every color token with its name and value; the type scale; spacing and radii; every component in every state; one EntryCard per area; three KpiCards (positive, negative, neutral delta); the hatched surface; the chart tokens as small swatches; the date and time formats.
- Interface text is in English.

## Part D — Documentation
In docs/design/visual-reference.md, replace the whole "Open items" section (heading included) with exactly:

## Decisions
Font families, icon family and design tokens are decided in ADR-0007. The dark palette remains open.

## ADR to record verbatim
docs/decisions/ADR-0007-design-system.md:
--- BEGIN ADR-0007 ---
# ADR-0007 — Design system

Status: Accepted

## Context
Beauty is the first priority of LifeOS. The visual identity is set by docs/design/visual-reference.md, whose primary reference is a light interface with colored areas, hairlines and tinted cards. Every screen must be built from shared, named decisions rather than local styling.

## Decision
Design tokens are defined once in TypeScript in the web style layer and exposed to CSS as custom properties by a theme; components use CSS Modules that reference only these properties. The light theme is the only theme for now; the structure allows a dark theme to be added as a second theme object. Text uses Plus Jakarta Sans; small section labels use IBM Plex Mono; both are self-hosted. Icons come from Phosphor: solid glyphs in area accents, line icons for navigation. Six areas (body, sleep, activity, heart, drinks, social) each have an accent, an edge and a tint color. Spacing follows a 4 px grid, radii are small, cards use hairlines instead of shadows, and text colors meet WCAG AA contrast. Times use the 24-hour format and dates the day-month order. A style guide page shows every token and component.

## Consequences
The look of the product changes only through the style layer. New components must be added to the style guide. Area colors are reserved for area data and never used as decoration. Fonts and icons work without internet access.
--- END ADR-0007 ---

## Acceptance criteria
- [ ] Plan approved before implementation.
- [ ] npm run build, lint, format:check and test succeed; test counts reported.
- [ ] A test fails if any CSS Module contains a color literal, a font-family, or a px value outside the style layer; demonstrate it once with a temporary violation, then remove it.
- [ ] Tests cover: every area has accent, edge and tint; every text and link color meets 4.5:1 on the surfaces where it is used (computed in the test); the date and time formatters; each component renders its states; both routes render.
- [ ] Screenshots of "/style-guide" at 1440×900 (full page) and 390×844 (drawer closed and drawer open), plus a 1440×900 screenshot of "/", stored next to the report.
- [ ] Fonts load from the app itself with no external request (checked and reported).
- [ ] visual-reference.md changed only as Part D says; ADR-0007 matches its text exactly.
- [ ] No comments in hand-written files, no Git command, no dependency outside the allowed list, no instruction file addressed to development tools, no file mentioning the tools used to produce the code.

## Out of scope
Dark theme, charts, real data, daily entry, Garmin import, API changes, any screen other than "/" and "/style-guide".

## Final instruction
Save this specification verbatim as docs/specs/0003-design-system.md (with any correction or plan approval appended verbatim) and your report as docs/reports/0003-design-system.md (Report 0003 — Design system and style guide: Status / Results / Commands / Changes / Deviations / Proposals for later specs / Open questions). Print the full report at the end.

Plan approved with the following answers.

1. The user chip shows "Loïc".
2. Use the "LifeOS" wordmark in weight 600, preceded by a small near-black mark (20 px, radius 6 px) holding the heart glyph in white, as the references pair a mark with the product name.
3. Yes, add --color-border-control #e5e5e5 for control outlines only (pills, search field, icon buttons, user chip).
4. Keep the sampled accents unchanged for fidelity. Glyphs always sit next to a text label.
5. Confirmed: "Thu 5 Mar" and "05/03/2026".
6. Keep Drop for drinks and Confetti for social.
7. Agreed: the useNarrowViewport hook reading the breakpoint token, with no media-query literal.

Proceed with the implementation, then verify, write the report, and print it in full.

# Task 0003 — Correction 1

## Mode
Plan first, short. Present as numbered items: (1) the Solar icon chosen for each of the six areas, the brand mark and every navigation or control icon, with its exact export name; (2) how icons are imported so that only the used icons reach the bundle; (3) the favicon. Then list your questions and stop. Do not write any file before approval.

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

## Context
Report 0003 is accepted, except for the icons. The area glyphs of the primary reference (docs/design/inspiration/primary-areas-calendar.png) are solid two-tone icons: a full shape plus a lighter second tone of the same color. Phosphor fill icons are single-tone and do not match. The production script is also 395 kB, which suggests the whole icon library is bundled. Phosphor is replaced by the Solar icon set by 480 Design.

## Allowed dependencies
Add @solar-icons/react (current stable, pinned exactly). Remove @phosphor-icons/react. If @solar-icons/react cannot import single icons without bundling the whole set, stop and report before implementing; do not work around it.

## Part A — Icons
- Area glyphs use the Solar BoldDuotone weight, colored with the area accent; the secondary tone comes from the icon itself, not from a new token.
- activity uses the dumbbell icon, as "Fitness" in the reference. Choose the closest Solar icons for body (weight or scale), sleep (moon or sleep), heart (heart with pulse), drinks (water drop or glass) and social (party or confetti, as "Social" in the reference). List them in the plan.
- Navigation and control icons use the Solar Linear weight, in neutral text colors.
- The brand mark keeps its near-black square, with the heart area icon in white, Bold weight.
- Icon sizes still come from tokens.

## Part B — Favicon
An SVG favicon reproducing the brand mark (near-black rounded square, white heart icon), served by the web app. No more 404 for the favicon.

## Part C — Bundle
Report the production script size before and after. The style guide and every component test still pass.

## Part D — Credits
Add a "Credits" section at the end of README.md with exactly: "Icons: Solar icon set by 480 Design, licensed under CC BY 4.0."

## ADR to record verbatim
In docs/decisions/ADR-0007-design-system.md, replace the line "Status: Accepted" with "Status: Accepted. The icon family is superseded by ADR-0008." Change nothing else in that file.

docs/decisions/ADR-0008-icon-family.md:
--- BEGIN ADR-0008 ---
# ADR-0008 — Icon family

Status: Accepted

## Context
ADR-0007 chose Phosphor. The primary visual reference uses solid two-tone glyphs for its areas, which Phosphor's single-tone fill icons do not reproduce, and the first implementation bundled the whole Phosphor library.

## Decision
Icons come from the Solar icon set by 480 Design, licensed under CC BY 4.0. Area glyphs use the BoldDuotone weight in the area accent; navigation and controls use the Linear weight in neutral colors; the brand mark uses the Bold weight. Only the icons actually used are bundled. The credit appears in README.md.

## Consequences
One icon family across the product, visually close to the reference. The license requires keeping the credit. Replacing the family later only touches the ui icon components.
--- END ADR-0008 ---

## Acceptance criteria
- [ ] Plan approved before implementation.
- [ ] @phosphor-icons/react is no longer a dependency; @solar-icons/react is pinned exactly.
- [ ] npm run build, lint, format:check and test succeed; test counts reported.
- [ ] Production script size reported before and after, and lower after.
- [ ] No 404 when loading "/" and "/style-guide"; the favicon is served by the app.
- [ ] New screenshots: "/style-guide" at 1440 full page, "/" at 1440×900, "/style-guide" at 390×844 with the drawer open, plus a close-up of the sidebar at 1440 wide (sidebar only, at device scale factor 2).
- [ ] ADR-0007 status line and ADR-0008 match their text exactly; README credit present.
- [ ] No comments in hand-written files, no Git command, no other dependency change, no instruction file addressed to development tools, no file mentioning the tools used to produce the code.

## Out of scope
Any other visual change, new screens, dark theme.

## Final instruction
Append this correction, verbatim and complete, to docs/specs/0003-design-system.md, with the plan approval appended after it. Update docs/reports/0003-design-system.md to describe the final state, put the new screenshots in docs/reports/0003-design-system/, and print the full report at the end.

Plan approved with the following answers.

1. Confirmed: alt-arrow-down for the pill and user chip chevron.
2. Use dumbbell-small for activity, the closest to the reference glyph.
3. Keep moon-sleep for sleep.
4. Accepted: the two color literals in public/favicon.svg, guarded by the test that compares them with the light theme tokens.
5. Yes, add the import restriction to eslint.config.mjs. Record it under Deviations.

Proceed with the implementation, then verify, update the report, and print it in full.
