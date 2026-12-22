# Report 0075 — Studio tabs: hover animation

## Status

Done, with Correction 1. Every acceptance criterion is met and every check passes.

- **Hover.** When the pointer enters a closed tab of Studio Drinks (Tabs layout), four things happen at once:
  - the background takes the hover surface and grows 5 px upward;
  - the name and the value rise 3 px;
  - the name takes the color of the tab;
  - the squares of the small chart play one wave.

  Leaving the tab reverses the background and the text.
- **The open tab never changes.** The keyboard focus gets the same background, lift and color, but no wave. With reduced motion, only the background and the color change, at once. Touch screens and the phone get no hover effect.
- **Correction 1: slate instead of blue.** Every blue of the Drinks tabs is now a slate. That covers the alcohol-free day, the current stretch, the four amount levels, the per-day and per-week charts, and the name of the Water and Coffee tabs. Coral is unchanged.

Things to know before you try it:

- **Two dark colors you set fall below the contrast rule.** I kept your exact values and wrote down each exception. See "Contrast after Correction 1" and "Open questions".
- **Coffee's name turns slate, like Water's.** Its small chart uses the same colors as Water's.
- **Nothing is released.** The version is unchanged. No migration. No new dependency.

## Checks

All ran on 22 December 2026, after the last change.

| Check | Result |
| --- | --- |
| `npm run build`, `lint`, `format:check` | Pass |
| `npm run test` | Passes. Web: 4521 tests (4505 before). Contracts: 525. API: 5029 passed, 2 skipped. Updater: 202. Release tool: 23 |
| `npm run test:integration` | Passes: 428 tests. Target line: `Database target: host 127.0.0.1:5432, database lifeos_test` |
| Live run | API on 4100, web on 5174, headless Edge, scratch database (`127.0.0.1:5433`, `lifeos_test`), the 14 outbound variables empty. No request to an outside address |

## Acceptance criteria

1. **Four effects on a closed tab, none on the open tab.** Measured in the browser on all five tabs (see "Measures"). Hovering the open tab changes nothing: background, position, color and squares stay the same.
2. **Bottom edge, width, no overlap.** At 1920 × 960, the hovered tab's bottom edge moves 0 px and its width changes by 0 px, on all five tabs. The value never overlaps the small chart, in English or French.
3. **Reduced motion and touch.**
   - Tests: the new `studio-tab-hover.test.tsx` checks the stylesheet:
     - every hover rule is inside `(hover: hover)`;
     - every movement is inside `(prefers-reduced-motion: no-preference)`;
     - only the background and the color remain outside it;
     - the open tab and the phone are left out;
     - the focus gets no wave.
   - Browser:
     - with reduced motion, the background and the name color change, with no lift, no growth, no wave, and a transition of 0 s;
     - under real touch, a pressed closed tab shows no change, at 1920 and at 390.
4. **Screenshots.** See "Screenshots".
5. **Build, lint, format:check, test and test:integration pass.** No new dependency.

## Measures at 1920 × 960

Dark theme, demo data. The tab is hovered from the side, then measured after the transition (1.3 s).

| Tab hovered (open tab) | Bottom edge | Width | Background layer (top → hovered) | Words | Name color | Squares in the wave | Gap value → chart, EN | Gap value → chart, FR |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Alcohol (Water) | 0 px | 0 px | 116 → 111, bottom stays 204 | −3 px | coral `#ff8a73` | 60 | 35.1 px | 62.5 px |
| Water (Alcohol) | 0 px | 0 px | 116 → 111, bottom stays 204 | −3 px | slate `#a8bccf` | 70 | 29.2 px | 12 → 10 px |
| Coffee (Alcohol) | 0 px | 0 px | 116 → 111, bottom stays 204 | −3 px | slate `#a8bccf` | 70 | 95.2 px | 63.4 px |
| Energy (Alcohol) | 0 px | 0 px | 116 → 111, bottom stays 204 | −3 px | coral `#ff8a73` | 40 | 43.9 px | 49.8 px |
| Weight (Alcohol) | 0 px | 0 px | 116 → 111, bottom stays 204 | −3 px | coral `#ff8a73` | 40 | 33.9 px | 29.8 px |

- **Hover surface.** `#1c1c1c` in dark, `#e6e6e6` in light. The transitions of the background, the lift and the color last 0.28 s.
- **Mid-wave.** About 230 ms after entering Alcohol, 40 of its 60 squares are scaled; the other tabs have none.
- **Keyboard.** The focus moves to Alcohol with the left arrow from Water. The layer goes 116 → 111, the words rise 3 px and the name turns coral; no square is animated. The existing focus ring is drawn.
- **French Water.** The tab is narrow there, so the frame of the chart already cut the left of the small chart before this task. During the hover the frame lets 2 px more show, so the scaled edge squares are not cut. The gap to the value goes from 12 to 10 px, with no overlap.
- **Nothing scrolls** at 1920 × 960 on the five tabs, in English and French. No text is cut.

## Contrast after Correction 1

| Color | Dark | Light |
| --- | --- | --- |
| Alcohol-free day | `#2b3744` (was `#1d4561`) | `#8394a6` (was `#4a90c4`) |
| Current stretch | `#a8bccf` (was `#46a8ea`) | `#1e2934` (was `#0f5a91`) |
| Amounts, levels 1 to 4 | `#3a4a5a` `#5f7081` `#8396a8` `#a8bccf` | `#7d8fa1` `#5d6d7d` `#3e4b58` `#1e2934` |
| Week at its target, columns of the per-day and per-week charts (`met`) | `#5f7081` (level 2, was `#2f78a8`) | `#5d6d7d` (level 2, was `#2a75b0`) |
| Name of the Water and Coffee tabs on hover | `#a8bccf` | `#1e2934` |

Ratios, as the contrast tests compute them:

| Pair | Dark | Light |
| --- | --- | --- |
| Amount levels on the panel | 1.93, 3.45, 5.77, 9.01 | 3.33, 5.32, 8.93, 14.77 |
| Neighbouring amount levels | 1.79, 1.67, 1.56 | 1.60, 1.68, 1.65 |
| Current stretch on the panel | 9.01 | 14.77 |
| Alcohol-free day on the panel | 1.45 | 3.11 |
| Current stretch against the alcohol-free day | 6.21 | 4.75 |
| Level 1 against the grey of zero days | 1.39 | 2.50 |

- **Alcohol-free day, dark.** It keeps its written exception with the same reason; "deep blue" now reads "dark slate". Its required ratio goes from 1.5 to 1.4, because `#2b3744` reaches 1.45.
- **Amount level 1, dark.** `#3a4a5a` reaches 1.93 against the 3 : 1 rule for marks. It now has a second written exception, required 1.9, with its reason: the three levels above it keep 3 : 1, and the box of each day gives its amount.
- **Light theme.** No exception is needed. A new test keeps the current stretch, the week at its target, the alcohol-free day and every amount level at 3 : 1 or more on the panel.

## Unchanged pages

Your build from before this task and the new build ran side by side on the same data. Every element was compared by position, size, color, font and text.

| Compared | Pages | Result |
| --- | --- | --- |
| Drinks, Sidebar layout, 8 sub-pages: 1920 px and phone, dark and light | 32 | Identical |
| Sleep (3 views), Body and Today in Studio: 1920 px and phone, dark and light | 20 | Identical |
| Drinks, Sleep and Today in Atlas: 1920 px and phone, dark and light | 12 | Identical |
| Drinks, Tabs layout, 5 tabs on the phone, dark and light | 10 | Only the background of blue squares changed, to slate. Positions, sizes, text and fonts are identical |
| Drinks, Tabs layout, 5 tabs at 1920, dark | 5 | The same slate changes. The 4 closed tabs now draw their `#151515` on the background layer, not on the tab itself |

## Screenshots

In `docs/reports/0075-studio-tab-hover/`, in English, with demo data.

| Screen | Files |
| --- | --- |
| Alcohol hovered while Water is open, 1920 × 960 | `alcohol-hovered-water-open-1920x960-dark`, `alcohol-hovered-water-open-1920x960-light` |
| One frame mid-wave | `alcohol-mid-wave-1920x960-dark` |
| Keyboard focus, reduced motion | `alcohol-focused-water-open-1920x960-dark`, `alcohol-hovered-reduced-motion-1920x960-dark` |
| Correction 1: Alcohol and Water at 1920 × 960 | `alcohol-1920x960-dark`, `alcohol-1920x960-light`, `water-1920x960-dark`, `water-1920x960-light` |
| Phone | `water-390-light` (default theme), `alcohol-390-dark` |

## What changed

| Area | Files |
| --- | --- |
| Tokens | `style/studio/studio-tabs-tokens.ts`: hover surface, coral and slate names, rise 5 px, lift 3 px, wave room 2 px, durations 280 / 600 / 24 ms, two easings, scale 1.3, brightness 1.4, the slate family. `style/studio/studio-look.ts` publishes them as `--studio-motion-*`, `--studio-ease-*` and `--studio-factor-*`, in the Tabs scope only. `style/studio/studio-tabs-contrast.ts`: the new pairs and the two exceptions |
| Component | `ui/studio/tabs/StudioTabs.tsx` (`accent` of a tab), `StudioTabs.module.css` (the layer, the hover, the focus, the wave), `MiniColumns.tsx` (the wave step of each square), `features/areas/studio/tabs/tab-summaries.ts` and `DrinksInTabs.tsx` (accent from the tone of the small chart) |
| Tests | `ui/studio/tabs/studio-tab-hover.test.tsx` (new), `style/studio/studio-tabs-look.test.ts`, `ui/studio/tabs/studio-tabs.test.tsx`, `app/studio-drinks-tabs.test.tsx` |
| Documents | `docs/architecture.md` (Tabs row), `docs/specs/0075-studio-tab-hover.md` (spec and Correction 1, verbatim) |

All paths under `apps/web/src` unless they start with `docs`.

## Deviations

- **The coral name is the coral used for text.** It is `#ff8a73` in dark and `#b23a22` in light, not the coral of the small chart's squares (`#c4563f`). The squares' coral reaches only 3.85 : 1 as text on the hover surface, and text needs 4.5 : 1.
- **Coffee is slate, like Water.** The spec says "the Coffee colour of its mini matrix". Its small chart has the same grey squares and slate today column as Water's, so the name follows the tone of the chart: coral for drinks, slate for amounts.
- **The light hover surface is `#e6e6e6`.** That is one step darker than the closed tab `#eeeeee`, the same step as the neutral chip.
- **The wave runs along the columns and rows.** It starts at the bottom-left square: the step is the column plus the row, with the row counted from the bottom as the squares are drawn. Each square peaks at half its 600 ms.
- **Leaving during the wave stops it at once.** The wave belongs to the hover, so it ends with it. The background and the text reverse as asked.
- **The chart frame gives 2 px room during the hover** (`waveRoom` token), so a scaled square at the edge is not cut.
- **The phone layout gets nothing**, even with a mouse in a narrow window. The rule that turned a closed tab's text white on hover now also needs a pointer that can hover, so touch screens never show it.
- **Correction 1, the target color.** `met` colors the week at its target, the columns of the per-day and per-week charts, and the "without alcohol" line of Weight. It takes level 2 of the slate family, which is close to the brightness of the old blue. The current stretch is level 4.
- **Correction 1, today in the small charts.** The today column of the Water and Coffee small charts uses the color of the current stretch, so it is slate now. Their grey squares are unchanged.
- **Correction 1, light theme.** The light family runs the other way, from a light slate to a dark one, as the old blues did. Its alcohol-free day reaches 3.11 : 1, so it needs no exception.

## Open questions

- **In dark, the lowest amount is hard to tell from a zero day.** Level 1 `#3a4a5a` against the grey of zero days `#333333` is 1.39 : 1; the old blue gave more than 2 : 1. I lowered that test to 1.35 in dark and kept 2 in light. Do you want level 1 a little lighter? Making it lighter would also make the even steps of the family smaller.
- **The light theme looks heavy.** Every amount level must keep 3 : 1, so the light day matrix is mostly dark slate. Is that the look you want, or would you take a quieter light family with written exceptions, like dark?

## Proposals for later specs

- The wave could finish when the pointer leaves halfway, instead of stopping. That would need a script, not only a stylesheet.
- The same hover could serve the sub-pages of the Sidebar layout, if that layout stays.
