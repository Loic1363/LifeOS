# Ideas backlog

Ideas kept for later. Nothing here is a decision; decisions live in docs/decisions/.

- Data entry from a phone.
- A check that verifies the links in all documentation files.

## Technical

- One runtime home for the drink catalogue and bounds shared by the API domain and the web app (requires an ADR).
- Expose createdAt and updatedAt in day responses.
- Optimistic concurrency on PUT /api/days/:date.
- A range route for weekly progress (year view).
- Measure GET /api/days payload size on the Raspberry Pi.
- An index on day_log(weight_kg) if timings require it.
- Trim the tools image (Prisma CLI, studio, pglite).
- Files time limits: audit every operation raced by the 5-second limit (rename, move, trash, empty trash) to make sure a late completion is never followed by a destructive clean-up, as was fixed for uploads in Task 0032.
- Dependency review: npm reports 12 vulnerabilities (9 moderate, 3 high); review them without npm audit fix --force, and plan Prisma 8 when it leaves release candidate.
- Lint memory margin: the web workspace lint peaks at about 1.4 GB of the 2 GB of CI; revisit with the per-page bundle split.
- A fixed updater action that removes LifeOS images older than the previous version, by full name, after a successful update.
- A marker for a first installation from a PC export: let data:import record that an export comes from a UTC database, or let development databases carry the decision row of instant_correction, so that the instants step of the first start keeps the exact values of the export; update "First install" of the runbook at the same time.
- Show the decision row of instant_correction (when, corrected or not needed, the counts) in System status.
- A route that measures the week's episodes, pages, outings and new words against the Goals panel targets, so Today can watch them.
- Classic progress bars on the first display of the day: check whether they fill once while Today waits for its data (`data-entrance="wait"`) and again when the entrance plays, as the Source rings did before Task 0041 held their fill at its start during the wait (Report 0041, Proposal 3).
- Local preview: import a backup of the Raspberry Pi into `lifeos_preview`, to look at real data on the PC without touching `lifeos`.
- A CI status badge at the top of `README.md`. Done in Task 0047.
- A guard that refuses a writing database command when no database address was passed and `.env` would be used silently.
- A latest-version badge in `README.md` once the repository is public.
- A copy of the backups outside the Raspberry Pi, on a network share or in the cloud.
- Absolute links to the task reports in the release notes.
- Navigation drawer focus on narrow screens: the drawer of `AppShell` should take the keyboard focus when it opens, keep it inside while open and give it back when it closes, as `SidePanel` and `BottomSheet` do with `ui/overlay/use-modal-focus`. This comes from reading the code (Task 0083: the drawer only closes on Escape); it still has to be confirmed in a browser.

## Confirmed modules (planned)

### English learning
- Track English level over time: a reference level reached in the past as the high point, and the current level, to be assessed.
- Weekly and monthly goals, such as "watch N episodes in English".
- Series progress: series, season and episode watched, with the date.
- Vocabulary: words and expressions with their translation, linked to the series and episode where they were found, with a total count and growth over time.
- Import an existing plain-text vocabulary list.
- Purpose: make watching series in English more motivating by making progress visible.

### Music practice
- Instrument practice sessions as part of Learning (removed from the pillar for now).

### Daily balance
- Relate sleep, alcohol, water, running and other daily values.
- First step: correlations measured on real data (for example sleep score after evenings above a given number of alcohol units).
- Later: an optional daily score whose weights are chosen by the user, never a hidden formula.

### Drinks and energy
- A usual drink with its volume, ABV and kilocalories per serving, used as the default for servings of that kind.
- Kilocalories from alcoholic drinks per day, week and month, and the equivalent body weight (about 7700 kcal per kilogram), shown as what replacing them with water would have saved.

### Milestones and records
- Running milestones from Garmin activities: first 5 km, 10 km, half marathon (21.1 km) and marathon (42.2 km), each with its date.
- Personal records: fastest 5 km and 10 km, longest run, biggest week.
- Weight milestones: first time under 100 kg, then every 5 kg.
- Streak milestones: 30 days logged in a row, first alcohol-free week, weekly alcohol limit kept four weeks in a row.
- A milestones page and a congratulation card on Today when one is unlocked.

### Nicotine
- Track a gradual nicotine reduction: the strength used over time, following a step-down plan; the model is to be specified.

### Evolution score
- A score of current habits over a rolling 30 days, comparable over time, split into pillars (health, learning, social) and combined into a global score.
- Transparent rules chosen by the user, each criterion capped.
- Learning blocks planned in a calendar and checked as done feed the score.

### Panels
- Review the density of the daily entry panel and the goals panel.

### Atlas
What Classic's "This week" shows on Today and Atlas does not show yet (Task 0056):
- The weight journey: the weight lost or gained of the planned change, and what is left.
- The running total and the number of runs of the week when no running goal is set.
- The week's alcohol energy: the kilocalories and their body weight equivalent.
- The running chart of the last 12 weeks.

## Later

- Achievements and milestones page (badges in the gym figure style, experience bar, levels, history and recap, not on Today).
- Learning videos: add a video by sharing it from the phone to LifeOS, without opening the Learning page.
- Learning videos: recognise a pasted YouTube link outside the Learning page and offer to add the video.
- Customisable Today (edit mode, show, hide and reorder blocks by drag and drop).
- Home renovation section (rooms, progress, budget, photos, isometric view of the house).
- Ambient display mode for a screen running all day.
- Pixel-art theme (the switchable themes exist since ADR-0030).
- Timeline of the day (exploration 03, direction C).
- Weekday marks in the week row (exploration 03).
- Hold countdown for timed exercises in guided mode.
- Outings per week chart on Social, with its insight sentence.
- Episodes and pages per week chart on Learning, with its insight sentence.
- Loading animation: the pixel evolution from exploration 04 as a progress indicator.
- Shop: spend coins on items for the character.
- Item families: worn (cap, beanie, headphones, watch, scarf, sunglasses), held (coffee mug, dumbbell, book, racket), companion (a cat or a dog that follows him), decor (plant, poster, lamp, rug, shelf).
- Reward chests with a choice of one item among three, rarer chests for diamond tiers.
- Records page under Milestones.
- Files: recently added and recently deleted views.
- Files: folder sizes view.
- Files: recognise study folders (projects, construction sites, internships) and surface them.
- Files: a name index if search becomes slow on the drive.
- Files on desktop: bring it to the quality of the phone layout (for example the free space shown at the bottom). Task 0037 made the explorer fill the whole content area, like a native file explorer: no outer margin, border or rounded corner, only its panes scroll, and the status bar with the free space is the last line of the window; on a phone the list now runs from one edge of the screen to the other. What remains: the project lead's comparison of the desktop and phone layouts after some use, to name what still falls short. The checks of Task 0037 at 1366 and 1920 px found nothing more.
- Today page redesign: room for a routines card next to the existing cards (eight cards are too many in one row; consider two rows or a different arrangement).
- Sleep: a bedtime plan.
- Reminders and notifications for routines ("X pages left to read this week").
- Routines as score targets: let the user's routines set the weekly targets of the score (requires an ADR).
- Routines: presets for gym, running and reading routines.
- Routines: statistics on the Health page.
- Routines: correcting a past occurrence from the statistics.
- Calendar: syncing with Google Calendar or Outlook, so that events entered there appear in LifeOS, and perhaps the other way round (which calendars, one way or both, how a routine is sent out, where the account is authorised from a local network).
- Calendar: quick actions on a routine straight from a day of the month or the week, without opening the day.
- Routines: validate a reading or a series routine on fixed days from the pages and the episodes logged that day.
- Routines: carry a time of a frequency over to the next period (a postponement).
- Today: optional lines for sleep times and heart range if they are missed.
- Garmin smart scale: import weight and body composition from Garmin when available (check that the personal API exposes them), while manual weight entry stays possible at any time as a fallback; define which value wins when both exist for a day.

### Home upkeep
- Recurring home tasks: tidy the room about every 1.5 weeks, vacuum every 2 to 3 weeks, change the sheets monthly.
- A recurrence with a tolerance window; the next date is counted from the day it was really done; one tap to mark done from Today or the calendar.
- Coins for each task done on time.
- A new Health component "Home upkeep", full when every task is up to date and decreasing with the delay; it requires sharing Health's 400 points among six components (an ADR decision).
- Shown in the calendar as a source that can be switched on.
- Later: a streak achievement, more tasks (plants, laundry, bins).

### Insights backend
- Return each link's coefficient and its lag in days with the strength word, so the matrix can size its dots continuously, the pair detail can show the number, and a measured guide line can join the scatter.
- Give Drivers, Best days, Aftermath and Progress a days parameter, so the period selector applies to every tab.
- Return the days still needed for Drivers and Aftermath, as readiness.daysNeeded does for links, instead of the web deriving them.
- Arrow-key movement between the dots of the matrix (a real grid), and keep the chosen pair in the address.