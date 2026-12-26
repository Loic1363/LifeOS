# Report 0084 — Today in Studio

## Status
Done. In Studio, Today is one page without tabs, under the existing day header (date, previous / today / next, date picker, Log day) and the application bar, which are unchanged. The left half holds the greeting and the score zone ("Score au cœur": three pillar rings around the score). The right half holds On the road and Left today, which scrolls inside its own space. One strip of figures and weekly targets runs across the bottom, behind a hairline. There are no cards or panel backgrounds. Below 1120 px the page is one column: greeting, score zone, strip (two columns on a phone), On the road, Left today.

Every figure comes from existing hooks and endpoints. Nothing new is stored and no endpoint was added. Colour appears only on the pillar rings and their dots, the area squares of the list, the target lines and the confetti; everything else is neutral grey and white, and the map follows the theme in neutral greys.

Atlas, Classic and Source keep their Today, and every Studio area page is unchanged. Old and new builds were compared element by element: no difference. ADR-0053 is recorded with the number given (it was free), with the markdown headings of ADR-0050.

## Phases
| Phase | Content |
|---|---|
| 1 | Spec and ADR-0053 written byte-exact from the session record; "before" copy of the web build and sources; Today tokens, look, contrast pairs and their tests |
| 2 | Pure view functions (period, greeting sentences, other-day title, pillar rows, strip cells, road row and places, Studio day list) with their tests; messages in English and French |
| 3 | UI parts: rings, greeting icons, week bars, sparkline, confetti, route overlay, count-up, the entrance motion; the map projection, overlay and place-name room in `RouteMap` |
| 4 | Frame, hero, greeting, road, list, strip, the override, page tests |
| 5 | Live run on the preview data of "Alex", the fixes found there, measures, old/new build comparison, screenshots |
| 6 | Architecture, full suites, builds, lint, format, report |

The progress file `docs/reports/0084-progress.md` was updated at the end of each phase. It is folded into this report and deleted.

## Plan answers applied
1. **Home marker:** the start of the day's first track. A stop within 150 m takes its place and keeps its name; otherwise a marker named "Home" / "Domicile" is added. It is drawn filled and breathes slowly.
2. **Map:** it follows the theme, with neutral dark greys in dark and light greys in light, and keeps its credit, note and stillness.
3. **Sparklines:** only on Weight, Sleep score, Steps and Resting HR: the real weigh-ins of the day summaries, and the latest 14 Garmin days up to the day shown. None on Alcohol-free or the weekly targets, and no extra weekly-target calls.
4. **Another day:** no icon; the title is the long date ("Friday 25 December"). The sentence is "5 h 55 min of sleep (score 75), 1 of 2 routines done and 10,764 steps.", or "Here is that day." when there is nothing to say.
5. **Strip at 1440 px:** one row. " / target unit" may wrap under the value; with the demo data it fits beside the value at 1440 and 1920.
6. **Change:** Left today on Studio Today shows the "Drinks" and "Mood and energy" prompts while they are not logged, with the lines and actions of Classic. Atlas keeps `SHOWN_ELSEWHERE` (see Deviations).

## Greeting sentences
The clauses of each period come in their order. A clause without data is left out, the rest are joined by the list rule of the language, and the first letter is capitalised.

| Period | English | French |
|---|---|---|
| Morning, 05:00–11:59 | "7 h 20 min of sleep (score 83) and 6 routines today, starting with Water the plants." | "7 h 20 min de sommeil (score 83) et 6 routines aujourd'hui, à commencer par …" |
| Afternoon, 12:00–17:59 | "8 days without a drink, 1 routine left and a score up 45 points in 30 days." | "8 jours sans alcool, 1 routine restante et un score en hausse de 45 points en 30 jours." |
| Evening, 18:00–21:59 | "1 routine left before bed and 5,229 steps so far today." | "1 routine à faire avant de dormir et 5 229 pas aujourd'hui pour l'instant." |
| Night, 22:00–04:59 | "Your bedtime goal is 23:30 and Water the plants is still open." | "Votre objectif de coucher est 23:30 et … reste à faire." |
| Nothing applies | "Here is your day." | "Voici votre journée." |

The title is "Good morning / afternoon / evening / night, Alex" ("Bonjour", "Bon après-midi", "Bonsoir", "Bonne nuit"), with the first word of the display name, and without a name when there is none. The period is read on the clock of Brussels, like the day, and is checked again every minute.

## What was built (web only)
| Layer | Content |
|---|---|
| Style | `style/studio/studio-today-tokens.ts` (the neutral greys of each scheme, the map group, text styles at 400/500/600, sizes, shares, counts, motion, easings); `studioTodayLookOf` in `studio-look.ts` (the theme with its map replaced, the `--studio-today-*` properties); `studio-today-contrast.ts` |
| Language | `messages/{en,fr}/studio-today.ts`; `language-tools` adds `shaped(value, decimals, grouped)` for the count-up |
| UI | `ui/studio/today/`: `ConcentricRings`, `GreetingIcon` (rising sun, sun, setting sun, moon with stars, outline only), `StudioWeekBars`, `TodaySparkline` (reuses `sparkline-model`), `ConfettiBurst`, `RouteOverlay`, `CountUpText` with `counted-figure`, and `today-motion` (`useTodayEntrance`). `StudioScope` takes `look="today"`. In `ui/RouteMap`, `still-map` reports its projection (`onView`), `RouteMap` takes an optional `overlay`, and `route-map-style` takes `routeApart` and `placeNames` (no track or marker layers; invisible symbols keep room for the place names, toward the middle of the route) |
| Features | `features/today/studio/`: `StudioTodayFrame` (slot `TodayFrame`) and `StudioTodayHero` (slot `TodayHero`), `StudioGreeting`, `StudioRoad`, `StudioDayList`, `FigureStrip`; the view functions `greeting-period`, `greeting-sentence`, `studio-score`, `figure-strip`, `studio-road`, `studio-day-list`, `studio-today-layout`; `use-today-clock` (`useEntranceWindow`, `usePeriod`, `useTopOnPage`), `studio-today-span` |
| Atlas, same behaviour | `atlasDayList` takes an optional filter (default: the Atlas rule); `atlas-key-figures` exports `largestUnitsOf`; `atlas-road` exports `periodsView`. Atlas passes nothing new to `RouteMap` |
| App | `style-overrides.ts`: Studio overrides `TodayFrame` and `TodayHero` |
| Docs | `docs/architecture.md`: Styles and Languages updated, a new section "The Studio Today", Road data and The road map updated |

**How each block works:**
- **Height.** The frame measures its own top on the page and takes the window height left under it, less the gutter, with a least height below which the page scrolls.
- **Score zone.** The rings go beside or under the pillar rows, whichever gives the larger rings. They fill the height of the half only when the frame is split.
- **Map.** In Studio the map is drawn by MapLibre without the track or markers. The page draws them in an SVG overlay placed with the map's projection: each line of the track drawn in turn, ringed markers, the filled breathing home marker, and the place names above the route with a halo, on the side facing the route's middle. The map keeps invisible room for each name, so town labels give way.
- **Left today.** Done ticks the line, sends 36 confetti pieces in the eight area colours from its actions, then slides the line into Closed when the list comes back (FLIP). Under 560 px the timing goes under the name.
- **Strip.** The cells are buttons that open their area page. The alcohol-free stretch shows its two largest units, counted each second, and a changed unit slides in.
- **Motion.** On the first display of the day (the existing entrance rule), the sections rise 80 ms apart, the rings fill, the numbers count up, the route draws and the week bars and target lines grow. Parts that appear later run their own motion when they mount. Reduced motion shows the final state at once.

## Measures
Live run, final code, preview data of "Alex", 26 December 2026:

| Screen | Page scroll | Layout | Rings | Strip |
|---|---|---|---|---|
| 1920 × 960, light, dark, French | none | split | 380 px, rows beside | one row of 10, rests beside |
| 1440 × 900, light, dark, French | none | split | 380 px, rows under | one row of 10, rests beside |
| 1280 × 800 | yes | one column | 380 px | 5 a row |
| 390 × 844 (phone) | yes | one column | 358 px | 2 a row |

- **Cut texts:** at 1920 and 1440, none. The list scrolls inside itself (514 px of lines in 295 px at 1920 × 960).
- **Colour:** on every split screen, the only coloured elements are the ring arcs, the pillar dots, the list squares and the target lines (computed-style scan); the confetti is coloured too while it flies. No horizontal overflow, and no request outside the local servers.
- **Motion:** on a first display, up to 23 animations at once, then only the breathing of the home marker. With reduced motion, none at any time.
- **Road states:** ready (map, row), empty ("No drive today" with the week bars and totals, API clock moved to 05:40), unavailable (one line, Dawarich address on a closed local port) and not configured (no block; Left today takes the column).
- **Old build vs new build,** element by element (position, size, colour, font), at 1920 × 960 and 390 px: Atlas `/`, `/areas/body`, `/routines`; Classic `/`; Source `/`; Studio Drinks, Sleep, Sleep Stages, Social, Social Score, Activity, Heart, Body, Body Plan, Routines and Insights. 0 differing elements on all 32 pages.

## Screenshots
In `docs/reports/0084-studio-today/`:
- Today at 1920 × 960, 1440 × 900, 1280 and 390 px in the default theme (`today-*-default.png`), at 1920 in dark (`today-1920-default-dark.png`) and at 1440 in French (`today-1440-french.png`);
- the four greeting periods: morning (`greeting-morning-road-empty-1920.png`, also the empty road; `-1440-dark` too), afternoon (`today-1920-default.png`), evening and night (`greeting-evening-1920.png`, `greeting-night-1920.png`);
- another day (`another-day-1920.png`);
- the road states: ready (the `today-*` captures), empty (above), unavailable (`road-unavailable-1920.png`), not configured (`road-not-configured-1920.png`, `-1440.png`);
- a line marked done: the confetti 150 ms after the click (`done-confetti-1920.png`; the app's existing reward dialog starts to open over it) and the line in Closed (`done-closed-1920.png`);
- the sparkline on hover (`hover-sparkline-1920.png`) and the entrance half-way (`entrance-mid-1920.png`).

## Checks
Run once at the end, after the last change.

| Check | Result |
|---|---|
| `npm run test` (every workspace) | contracts 35 files, 539 tests; API 344 files, 5,187 passed, 2 skipped (as before); web 294 files, 5,165 tests; updater 12 files, 202; release 1 file, 23. All pass |
| `npm run test:integration` | 42 files, 431 tests, all pass; printed target `127.0.0.1:5432, database lifeos_test` |
| `npm run lint` | clean |
| `npm run format:check` | clean |
| Builds | `npm run build -w @lifeos/contracts`, `-w @lifeos/web` and `-w @lifeos/updater` pass (the web build prints its usual chunk-size warning). No API source changed; the API was type-checked with `tsc -p tsconfig.build.json --noEmit` (clean) and compiled into a scratch folder for the live run, removed afterwards |

**New tests**
- `style/studio/studio-today-look.test.ts` (6): the look follows the scheme, only the map is replaced, the properties, neutral greys only, every text at 4.5 : 1 and every mark at 3 : 1 in both themes, the written exception.
- `features/today/studio/`:
  - `greeting-period.test.ts` (2): the edges at 05:00, 12:00, 18:00 and 22:00, on the Brussels clock;
  - `greeting-sentence.test.ts` (13): every period, missing data, singular and plural, a score down or unchanged, the fallback, French, the other-day title and sentence, the facts from the list, the stretch and the Garmin day;
  - `studio-score.test.ts` (5), `figure-strip.test.ts` (6, with and without a running goal, missing values, the stretch units, the sparkline values), `studio-road.test.ts` (8: one marker per place, home within 150 m, an added home, no home without a track, the row, one stop, an empty day), `studio-day-list.test.ts` (3: prompts kept, Atlas unchanged, headings), `studio-today-layout.test.ts` (7);
  - `studio-today.test.tsx` (19): the split and single layout, the header kept, the greeting in the afternoon, the evening and another day, the score rows, the four road states, the list prompts and a line marked done moving to Closed, the strip with and without Running, the entrance delays (0, 80, 160, 240, 320 ms), no motion and no confetti with reduced motion, no entrance on a later display;
  - `stretch-units.test.tsx` (2): only a changed unit slides; nothing slides with reduced motion.
- `ui/studio/today/today-parts.test.tsx` (15): counted figures in both languages, the motion timings, the rings' geometry and drawing, the week bars, the icons, the sparkline, the route overlay (lines drawn in their share, markers, place names), the confetti.
- `ui/RouteMap/route-map-style.test.ts` (+4): the route drawn apart, room for names, no other address, the side of a name.
- Updated: `app/studio-style.test.tsx` (`/` is no longer "exactly as Atlas" in Studio; a new test checks that Studio keeps the header of the day and shows its own frame, without a window), `app/french-today.test.tsx` (Studio added: no English left), `test/style-literals.test.ts` (knows the `--studio-today-*` properties), `test/fake-still-map.ts` (reports a projection).

**Live run:**
- a scratch PostgreSQL container on 127.0.0.1:5433 (database `lifeos_test`, random password, printed target checked), with the preview data of "Alex" loaded through the migrations;
- the API compiled into `.cache/scratch-0084` and run on 4100 with all 14 outbound settings empty (Dawarich set to a closed local port for the unavailable state only), its clock moved to 05:40 for the morning;
- Vite on 5174, and previews of the old and new builds on 5175 and 5176;
- headless Edge blocking every request outside the local servers (0 blocked).

Everything I started was stopped and removed afterwards: servers by port, my Edge, the container with its volume, the scratch API build and `.cache`. I never queried port 4000.

Your preview was running all along (API on 4000 from `apps/api/dist`, Vite on 5173, PostgreSQL on 5432), so I never ran the root build. Its API was restarted by its own watcher three times: the moment I compiled the scratch API into `.cache` (pid 20800 → 32980), once during the live run (→ 32608), and once during the final checks (→ 12604). No API source and no file of `apps/api/dist` changed. It came back by itself each time and is running.

## Changes
New files:
- `docs/specs/0084-studio-today.md`, `docs/decisions/ADR-0053-today-in-studio.md`, `docs/reports/0084-studio-today.md` and `docs/reports/0084-studio-today/` (18 screenshots);
- `apps/web/src/style/studio/studio-today-tokens.ts`, `studio-today-contrast.ts`, `studio-today-look.test.ts`;
- `apps/web/src/language/messages/en/studio-today.ts`, `fr/studio-today.ts`;
- `apps/web/src/ui/studio/today/` (`ConcentricRings.tsx`, `ConfettiBurst.tsx`, `CountUpText.tsx`, `counted-figure.ts`, `GreetingIcon.tsx`, `RouteOverlay.tsx`, `StudioWeekBars.tsx`, `TodaySparkline.tsx`, `today-motion.ts`, `today-parts.module.css`, `index.ts`, `today-parts.test.tsx`);
- `apps/web/src/features/today/studio/` (`StudioTodayFrame.tsx`, `StudioTodayHero.tsx`, `StudioGreeting.tsx`, `StudioRoad.tsx`, `StudioDayList.tsx`, `FigureStrip.tsx`, `greeting-period.ts`, `greeting-sentence.ts`, `studio-score.ts`, `figure-strip.ts`, `studio-road.ts`, `studio-day-list.ts`, `studio-today-layout.ts`, `studio-today-span.ts`, `use-today-clock.ts`, `studio-today.module.css`, and nine test files).

Changed files:
- `apps/web/src/style/studio/studio-look.ts`, `style/index.ts`;
- `apps/web/src/ui/studio/StudioScope.tsx`, `ui/studio/index.ts`, `ui/index.ts`;
- `apps/web/src/ui/RouteMap/still-map.ts`, `route-geometry.ts`, `route-map-style.ts`, `RouteMap.tsx`, `RouteMap.module.css`, `route-map-style.test.ts`;
- `apps/web/src/language/language-tools.ts`, `messages/en/index.ts`, `messages/fr/index.ts`;
- `apps/web/src/features/today/atlas/atlas-day-list.ts`, `atlas-key-figures.ts`, `atlas-road.ts`;
- `apps/web/src/app/style-overrides.ts`, `app/studio-style.test.tsx`, `app/french-today.test.tsx`;
- `apps/web/test/fake-still-map.ts`, `test/style-literals.test.ts`;
- `docs/architecture.md`.

No API, contract, migration or dependency change. The preview data of "Alex" already fills every block (a drive every day in fictional Christchurch places, routines in every group, a running goal of 18 km), so it is unchanged.

## Choices
- **Page and colours.** The frame lies on the page background of the theme (the header above it uses the theme too), with the theme's text colours. The Today look replaces only the map colours and adds its own neutral marks.
- **Marker.** The frame is marked `data-style="studio-today"`: `data-style="studio"` already marks a Studio window, which this page is not.
- **Left today:**
  - a line has one visible action (`OccurrenceActionButtons` at the layout `compact`: Undo, otherwise Done, otherwise the first) and the others under More;
  - the chips and progress tracks of Atlas are not drawn, since E1 lists the parts of a line; their information stays in the muted timing ("1 time to go, 2 of 3 times");
  - on another day the heading is the weekday, as in Atlas.
- **Count-up.** The score, the shares, the strip values and the road figures count up from 0. Only the first figure of a text counts ("1 h 12 min" counts its hours). The final text is kept, hidden, for screen readers and tests.
- **Route drawing.** Each line of the track draws in its share of 2 s, linearly, so the route reads as one stroke from start to end.
- **Strip context.** The context lines of the Today figures are left out (F3). The alcohol-free cell shows days and hours, then hours and minutes under a day.
- **Confetti.** It uses the eight area colours of the theme. It is drawn above the page in its own scope, so its sizes come from the Today tokens.

## Deviations
- **Approved by the project lead:** Left today on Studio Today shows the "Drinks" and "Mood and energy" prompts while they are not logged, with the same lines and actions as Classic, because Logged today is not on this page. Atlas keeps `SHOWN_ELSEWHERE` unchanged (`isShownOnStudioToday`, tested against Atlas).
- **Marks of the list in the text colour.** In Studio Today's list the done mark (status green) and the missed mark (status red) take the text colour, so that no colour outside A5 appears; the shape of the mark still tells the state. Elsewhere they are unchanged.
- **Contrast exception.** A light area colour on its own ring track or target track is held at 2.7 : 1 rather than 3 : 1 (light Body 2.71, Gym 2.78, Learning 2.80, Activity 2.97). Every arc and line keeps 3 : 1 against the page around it, and its share is written beside it. The exception and its reason are in `studio-today-contrast.ts`, and the test fails under 2.7 or in dark.
- **Route in the light theme.** The route is a mid neutral grey (`#7f7f7f`, 3.58 : 1 on the light map ground) rather than a light grey, which would vanish on a light map. In dark it is the light grey `#d6d6d6`.
- **Place names.** They are drawn by the page above the route (SVG with a halo) rather than by the map, because names drawn under the route were crossed by it (seen live on "Home"). The map keeps invisible room for each name.

## Open questions
- Marking a routine done opens the app's reward dialog a moment later (existing behaviour of every style). It dims the confetti and covers the slide into Closed. Should Studio Today hold the dialog until the motion ends?
- The greeting counts the routines of the list (To do and Closed, not To watch). A frequency routine done from To watch moves to Closed and then counts as a routine of the day.

## Proposals for later specs
- Hold the reward dialog until the motion of a line marked done has ended.
- A labelled "Start" when the day's track starts far from any stop and far from the usual start, rather than "Home".
- The phone layout of Left today: the actions under More only, so a line keeps its name whole.
- Page background in Studio: the Studio window greys (sidebar, content, inner step) on Today too, to match the area pages.
