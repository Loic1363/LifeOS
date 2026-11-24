# Ideas backlog

Ideas kept for later. Nothing here is a decision; decisions live in docs/decisions/.

- Calendar view of daily entries, as a secondary screen.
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

### Routines
- Recurring habits to define and track. Details to be specified.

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

## Later

- Achievements and milestones page (badges in the gym figure style, experience bar, levels, history and recap, not on Today).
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
