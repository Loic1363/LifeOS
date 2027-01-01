# Features in detail

What each area of LifeOS does, the settings it reads and the routes of its API. These sections were part of the repository's front page before Task 0047.

## Garmin

LifeOS reads Garmin data through the Garmin Connect Personal API (ADR-0015). The key lives only in the root `.env`:

| Variable                          | Purpose                                                                                                                             |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `GARMIN_PERSONAL_API_KEY`         | The Personal API key created in Garmin Connect. Without it the API starts normally and reports Garmin as not configured.            |
| `GARMIN_PERSONAL_API_KEY_EXPIRES` | Expiry date of the key, `YYYY-MM-DD`. The app shows a banner from 14 days before it.                                                |
| `GARMIN_SYNC_INTERVAL_MINUTES`    | Minutes between automatic syncs, 180 by default; `0` turns them off. The first automatic sync runs one minute after the API starts. |

A sync reads daily summaries, sleep and activities from 2026-04-16 the first time, then from three days before the last successful sync. Records are upserted, never duplicated and never deleted. Garmin weight and body composition are ignored.

| Route                                              | Purpose                                                        |
| -------------------------------------------------- | -------------------------------------------------------------- |
| `GET /api/garmin/status`                           | Key, expiry, running sync and last sync                        |
| `POST /api/garmin/sync`                            | Start a sync, or get the one already running                   |
| `GET /api/garmin/days?from=&to=`                   | Garmin values per day, with the night and the running distance |
| `GET /api/garmin/activities?from=&to=&runs=true`   | Activities, runs only with `runs=true`                         |
| `GET /api/garmin/running-weeks?from=&to=&through=` | Running distance per ISO week                                  |

## Calendar

The calendar at `/calendar` (ADR-0018, ADR-0020) stores calendars and events with Europe/Brussels wall times. A recurrence (daily, weekly, monthly or yearly, every N, until a date) applies to the whole series; a day missing from a month falls on its last day. Belgian public holidays are computed, never fetched.

Only user calendars exist. Each has one switch per automatic source (`belgianHolidays`, `runs`, `outings`, `workouts`), on for a new calendar, and one calendar is the default: it receives new events and cannot be deleted. An automatic item appears once, as soon as one visible calendar includes its source. Routines are not a source: every occurrence of every routine is listed whatever the calendars are, with the periods of the frequency routines (`periods`), and the "Routines" switch of the calendar page, kept in the browser, is the only way to hide them (ADR-0038). The page shows a month (the default) or a week as lists, without an hour grid; `?day=` opens a day.

An all-day event can be marked as a day off ("Day off" in the event panel, `dayOff` on the event). A timed event cannot: the API refuses it and the database checks it. A day off counts in every calendar, hidden ones included.

`GET /api/calendar/day-marks` gives, for each day of a range that has one, the reasons that make it stand out: its public holidays and eves (`publicDays`, by key and kind), whether it is a day off, its number of outings and its number of alcoholic drinks. The public days are computed by country, Belgium being the only one and the default: the ten Belgian public holidays, and 24 and 31 December as eves. Studio Sleep marks its nights with them.

| Route                                           | Purpose                                                                                        |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `GET /api/calendar/calendars`                   | Calendars with their default flag, source switches and event counts, and the automatic sources |
| `POST /api/calendar/calendars`                  | Add a calendar, with every source unless `sources` says otherwise                              |
| `PUT /api/calendar/calendars/:id`               | Rename, recolour, hide a calendar or change its source switches                                |
| `DELETE /api/calendar/calendars/:id`            | Delete a calendar with its events; 409 for the default calendar                                |
| `GET /api/calendar/occurrences?from=&to=`       | Events of the visible calendars and the sources they include, for 400 days at most             |
| `GET`, `PUT`, `DELETE /api/calendar/events/:id` | Read, replace or delete an event and its whole series                                          |
| `POST /api/calendar/events`                     | Add an event                                                                                   |
| `GET /api/calendar/day-marks?from=&to=`         | Public holidays and eves, days off, outings and alcoholic drinks of each day, 400 days at most |

## Outings, people and the score

A log day holds any number of outings (ADR-0024). They travel with the day: `PUT /api/days/:date` takes `outings`, each with a description, optional `start` and `end` times and optional `people`; an end earlier than the start is on the next day. An outing or a workout that starts before 05:00 on a log day falls on the next calendar date in the calendar and in every time computation (ADR-0026). Names are matched without case or accents, and a person named on no outing any more is forgotten.

| Route                        | Purpose                                                                                                                      |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/people`            | The known names, for the suggestions of the entry panel                                                                      |
| `GET /api/people/seen?date=` | Each person with a number of outings over the 30 days ending on that day, most seen first                                    |
| `GET /api/score?date=`       | The evolution score out of 1000 with its pillars, their change in 30 days and their criteria (ADR-0016, ADR-0023)            |
| `GET /api/score/history`     | One total per ISO week between `from` and `to` with the points of each pillar, recomputed with the current rules and targets |

Health has six criteria (ADR-0025, ADR-0035): sleep and alcohol, 70 points each, then running, weight plan, gym and home upkeep, 65 each. Home upkeep comes from the home plans settled over the last 30 days: a missed occurrence costs its whole share, a declined one half, a postponed one done in time nothing; while no home occurrence is settled it is worth 0 and shown as "Not tracked yet". Gym, Learning and Social use weekly targets, which are goals: `weeklyGymSessions`, `weeklyEnglishEpisodes`, `weeklyPagesRead`, `weeklyNewSenses` and `weeklyOutings` on `GET` and `PUT /api/goals`. Left empty, they default to 3, 5, 100, 30 and 2. A YouTube video counts in the English episodes criterion by its duration, 40 minutes of video for one episode (ADR-0037). `GET /api/weeks/:isoWeek/targets?through=` measures one week against these goals for the weekly targets of Today in the Atlas style: gym sessions, English episodes (videos included, rounded down to whole episodes), pages read and alcohol-free days, with the drinks of the week against their maximum, and the running kilometres when a running goal above 0 is set; an empty goal takes its default.

## Gym

The Gym page at `/areas/gym` (ADR-0025) holds routines and workouts. An exercise is built in (push-up, elevated push-up, bodyweight squat, dumbbell biceps curl, plank, crunch) or custom, is measured in repetitions, repetitions per side or seconds, and is bodyweight or weighted. A workout belongs to a log day and is logged afterwards in a panel that saves by itself from the first edit (a routine that is only chosen is saved at "Done"), or set by set in the guided mode at `/areas/gym/guided/:routineId`, which has a rest timer and keeps the screen awake where the browser allows it. A day with at least three sets is a gym session. Workouts appear in the calendar under the automatic source "Workouts".

| Route                                                           | Purpose                                                                               |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `GET`, `POST /api/gym/exercises`                                | The exercises, built in first; add a custom exercise                                  |
| `PUT`, `DELETE /api/gym/exercises/:id`                          | Rename or delete a custom exercise; its kind and its deletion only while it is unused |
| `GET`, `POST /api/gym/routines`                                 | The routines in order; add a routine                                                  |
| `PUT /api/gym/routines/order`                                   | Reorder the routines                                                                  |
| `GET /api/gym/routines/:id/session`                             | The sets to offer for a routine: those of its last workout, otherwise its plan        |
| `PUT`, `DELETE /api/gym/routines/:id`                           | Replace or remove a routine; its workouts stay                                        |
| `GET /api/gym/days/:date`                                       | The workouts of a log day with their totals                                           |
| `GET /api/gym/overview?date=`                                   | Sessions of the week and target, recent workouts, best set and weekly volume          |
| `POST /api/gym/workouts`, `PUT`, `DELETE /api/gym/workouts/:id` | Log, replace or remove a workout                                                      |

The exercise figures are generated: `npm run figures -w @lifeos/web` rewrites the drawings in `apps/web/src/ui/GymFigure/figures` and the stylesheet `apps/web/src/style/figures/gym-figures.css` from `apps/web/scripts/gym-figures`. A test fails when the files differ from what the generator writes.

## Routines

The Routines page at `/routines` (ADR-0035, ADR-0038; `/plans` redirects, and the code, the tables and the API keep the name plan) holds what is done again and again. A routine is of one of two kinds: on fixed days (chosen weekdays, every week or every N weeks, with an optional time and an optional last day), or a frequency (a number of times in a week, in 2 to 4 weeks or in a month, on any days; for reading, series and running it may be counted in pages, books, episodes or kilometres instead of times). Its category is home, gym, running, reading, series or other. Its occurrences are planned, done, declined, postponed or missed; each time of a frequency is an occurrence of its own, which lands on the day it was done, and a missed one on the last day of its period. A synced run and a saved gym session validate an occurrence by themselves, logged pages and episodes advance an amount; everything else is marked by hand, and what is marked by hand wins.

A done occurrence earns 5 coins, an amount reached in a week 15 and in a month 40. A decline freezes the streak of a routine and a miss breaks it. Home routines feed the home upkeep of Health; the category other counts in no pillar. "Delete" archives a routine: it leaves the list and the calendar, what it counted stays in the statistics and in Health, and it can be restored. Changing a routine only changes what comes next.

| Route                                   | Purpose                                                                                         |
| --------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `GET`, `POST /api/plans`                | The routines with their next occurrence, current period, streak and last occurrences; add one   |
| `GET /api/plans/presets`                | The four home tasks offered when creating a routine                                             |
| `POST /api/plans/preview`               | The next five dates a draft would create, or its next five periods; nothing is saved            |
| `PUT /api/plans/:id`                    | Change a routine; a new rhythm counts from today                                                |
| `PUT /api/plans/:id/status`             | `active`, `paused` or `archived`                                                                |
| `GET /api/plans/day?date=`              | The occurrences shown on a day, the periods that contain it, and the next occurrence            |
| `PUT /api/plans/:id/occurrences/:dueOn` | `done` (with `doneOn`), `decline`, `postpone` (with `to`), `miss` or `reset` for one occurrence |
| `GET /api/plans/statistics?weeks=`      | Rates, streaks, weekday and weekly counts and period results over 4, 12, 26 or 52 weeks         |

## Chart insights

Each chart of the Body, Sleep, Activity, Heart, Drinks and Gym pages shows one sentence in its header and one marker on the period it is about (ADR-0027): a record, then a streak on one side of the average, then a record week, otherwise the comparison with the average. The API writes the sentence from one year of history.

| Route                           | Purpose                                                                            |
| ------------------------------- | ---------------------------------------------------------------------------------- |
| `GET /api/insights/:area?date=&language=` | The sentence of each chart of an area page, with its tone, its rule and its period |

## Styles

Settings, section "Appearance", and the account menu offer four arrangements of the interface, independent of the theme: Atlas (the default), Classic, Source and Studio (ADR-0036, ADR-0039, ADR-0045). The main menu and the top bar are the same in all of them.

Studio has its own Drinks and Sleep. Sleep, and Drinks in its Tabs layout, show their sections as tabs at the top of a panel, and the sidebar stays the main menu (ADR-0049). The sub-pages of Drinks in its Sidebar layout are in the sidebar: opening one of them slides the main menu away, "Main menu" brings it back without leaving the page, and the "›" beside the open area returns to its sub-pages. The title above the sub-pages opens a menu of the other areas. The top bar is one band with the logo, on every page. Every other page looks as in Atlas (ADR-0046).

Sleep has four tabs, each with its value and a small chart drawn from one chart of its panel:

- **Last night**: the time slept in large figures with the bedtime and the wake time, night by night over 7 nights ("Show 30 nights" for the 30), the four stages of the night, the score of every night, the hours of the last 14 nights as bars coloured by their score (with the nightly goal as a dashed line once it is set), and the average score of the last 6 weeks as a list of bars. "Go to a night" in the header shows another night. The small chart is the night's stages, grouped, each on its own level: Garmin gives their totals, not their order.
  - "Score every night" shows its title alone with a round "i". Hovering or focusing the header, or tapping it, shows the 30-night average, the best score and the 7-night average beside the title, with the nights they cover when some are missing. The "i" opens the key: the four score levels, "No score", "Not recorded" and the markers.
  - A night is marked by the day it starts on, the evening before waking, with one icon in the corner of its square: a star for a public holiday or an eve, then a sun for a day off, then two people for an outing, then a glass for alcoholic drinks. The box of the square names every reason.
- **Duration**: the average of 7 nights with a strip of the last 30 nights (green at the nightly goal, deeper coral the further below it), the nights at the goal and the 7-night gap to it; the hours of every night, with the figures of its header, its key and the marked nights in the box of the "i", and a loupe on the square pointed at; the average, longest and shortest of 30 nights, with their dates and bars crossed at the average; the hours per night with the target line and the time missed this week under the target.
- **Stages**: the night as a ring of its four stages with the deep sleep in its centre and its best, the stages of the last 14 nights, then REM, light and awake each with its share against the 30-night share and its last 7 nights as small bars, deep sleep of every night, and deep sleep and REM per night. The box of the deep sleep figure and of each stage row gives the 30-night average, the longest and the shortest night of the 30, with their days.
- **Schedule**: the bedtime of the night against its average and the wake time, bed to wake over 14 nights, the average bedtime and wake time and their regularity, the bedtime of every night, the bedtime per night with the goal line and the late nights per week.

A late night is a night asleep after the bedtime goal. The two sleep goals are `nightlySleepMinutes` (4 to 12 hours, in quarters of an hour, entered in hours) and `bedtime` (a time of day, `HH:MM`) on `GET` and `PUT /api/goals`, set in the Goals panel, section Sleep, with 8 h and 23:00 suggested. Without them, the charts say "No target" or "No goal" and draw no line. When a tab is narrow, the words beside its value give way first, so that its small chart keeps room; they are still read by screen readers.

Drinks has two layouts to compare for now, chosen in Settings, section "Appearance", under "Drinks layout", which shows while Studio is the style (ADR-0048). The choice is kept by the installation, so it is the same on every device.

- **Tabs**, the default: Alcohol, Water, Coffee, Energy and Weight at the top of a panel, each with its value and a small chart. The sidebar stays the main menu. Alcohol holds the alcohol-free counter, every day with its number of drinks, the figures of the month and the weeks; Energy also holds soda. "Edit last drink" is greyed out, with the reason, while no alcoholic drink was ever logged.
- **Sidebar**: the sub-pages below.

| Page | Sub-pages |
| --- | --- |
| Drinks, in the sidebar | Overview, Drinks, Alcohol-free days, Energy, Water, Coffee, Soda, Weight |

On Overview, a strip of days chooses the day told by the sentence under it. The month figures and the alcohol-free ring always stay on today. `GET /api/days` gives, for each day, the number of alcoholic drinks (`alcoholicDrinks`), the volume of soda (`sodaMl`) and the energy of alcohol and of sugary drinks (`alcoholicKcal`, `sugaryKcal`) besides its other figures.

Drinks, Alcohol-free days, Water, Coffee, Soda and Weight show every day since the start of the statistics, up to a year, as one square a day (ADR-0047). A day that is not logged is an outlined square, different from a day at zero. On Drinks, the weeks are columns of dots: one dot is one drink and a full column is the weekly limit.

## Language

Settings, section "Language", switches the interface between English and Français (ADR-0044). The choice applies at once, is kept by the installation and reaches the other devices when their page is reloaded. Dates, figures, plurals and units follow the language.

In French today: the menu, the top bar and its panels, Settings, Today in the three styles, the Log day panel with its learning, word and gym parts, and Insights, and Drinks and Sleep in the Studio style. The other area pages, Drinks and Sleep in the other styles, Gym, Learning, Calendar, Routines, Files, Character, Achievements, Shop and the Style guide stay in English for now, as do the built-in exercise names. What you typed is never translated.

The sentences of the charts and of Insights are written by the API: `language` is `en` or `fr`, and without it the answer is in the language of the installation.

## Statistics: Insights

Insights (ADR-0042), under "Statistics" in the sidebar, crosses the daily values of LifeOS since a start date, the default, or over the last 30, 90 or 365 days, never before the start date. The start date is the first day with an entry made by hand, or the one chosen in Settings, "Count statistics from".

**Overview**, at `/statistics/insights`, shows two to four series on one time axis, each on its own scale (7-day averages beyond 30 days, daily values up to 30), the links between series, a sentence for the day and one for the week, and the average of each chosen series per weekday with its number of days.

**All series**, at `/statistics/insights/all-series`, shows any of the twenty-two series on one large chart, chosen one by one or by preset (Main, Sleep, Body, Habits, Learning, All, None), then one row per series in real units. Pointing at a series brings its line forward; pointing at a day, with the mouse, a finger or the keyboard, reads that day on every chart. A missing day is a gap.

**My charts**, at `/statistics/insights/my-charts` (ADR-0043), holds the charts you define once and find again every time: a title, a type (lines, area, bars or stacked bars), one to four series and a period of their own. "New chart" opens the editor, where a series that does not fit the type stays visible with the reason. Each chart can be moved up or down, edited and deleted. An empty tab offers two ready-made charts, "Sleep" and "Weight". A chart whose bars would be too thin shows one bar per week or per month, with the daily average.

Four tabs answer one simple question each, by comparing days since the start date in real units. Each figure gives its number of days and each difference its interval; a line that is not clear reads "Uncertain", and a line without enough days says how many are missing.

In Drivers, Best days and Aftermath, a difference leaves out the slow trend and the weekday habit of the series, and its interval is at 95 %. A line also reads "Uncertain" when chance alone could give it among all the lines shown together. The averages beside it stay plain, so they may differ by more or less than the difference. Progress measures change over time: it keeps plain values and a 90 % interval.

- **Drivers**, at `/statistics/insights/drivers`: what goes with a better or worse value of one series. Ten habits, such as "3 or more alcoholic drinks", "A run" or "A night under 6 hours", each with the average after it and without it.
- **Best days**, at `/statistics/insights/best-days`: what is different on the best days for mood, energy or the sleep score, against the worst.
- **Aftermath**, at `/statistics/insights/aftermath`: one habit, one to four outcomes, and the difference on the day, the next day, the day after and the third day. A sentence says until which day each outcome stays clear.
- **Progress**, at `/statistics/insights/progress`: the first 14 days against the last 14 for every series, better first. It needs 28 days since the start date.

A link says that two series go together or opposite, on the same day or one day later, with its strength (light, clear, strong) and the number of days it rests on. It is listed only from 21 paired days and after a protection against chance, so real but weak effects stay out until enough days are recorded; at 30 days almost none can pass. A link is never a cause. Everything is computed by the API when the page is opened, and nothing computed is stored.

**In the Studio style** (ADR-0055), Insights is one page in five tabs, each with its value and a small chart: Overview (the links found), What helps (the former Drivers: the largest clear difference for the sleep score, such as "−7 after a drink"), Aftermath (the days the outcomes of 3 or more drinks stay clear, such as "2 days to recover", or "No clear effect"), Progress ("6 of 21 better") and My charts (the number of charts). Overview opens on a matrix of the links: each pair once, a dot sized by strength (light, clear, strong) in the together or opposite color; a click, a tap or Enter on a dot shows the pair: its direction and timing, its paired daily values with their trend line when it agrees with the link, and its strength, timing and days. Overview ends there. What helps has two modes, Habits (one row per habit, without and with on one axis) and Best days. Aftermath picks its habit among pills and draws four bars per outcome; Progress draws one tile per series with a verdict: its 7-day average over the period, the first and last 14 days shaded with their averages, and one line names the series that have too few days yet; the notes of What helps, Aftermath and Progress open from an i button after their headline; My charts shows the charts as tiles with a New chart tile. The period selector stays on Overview; the other tabs count since the start date. Every series keeps the color of its area. The old addresses keep working: `/all-series` opens Overview at the top, `/drivers` and `/best-days` open What helps in its two modes. The Studio ground fills the whole main area, up to the sidebar and top bar lines. Atlas, Classic and Source keep the tabs above.

| Route                                | Purpose                                                                                                                 |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------- |
| `GET /api/statistics/insights?days=&language=` | The twenty-two daily series with their weekday averages, the links, the two sentences and the days still needed for a link; since the start date without `days` |
| `GET /api/statistics/drivers?measure=&language=` | The ten habits compared for one series, `sleepScore` by default |
| `GET /api/statistics/best-days?measure=&language=` | Every series on best and worst days for `mood` (the default), `energy` or `sleepScore` |
| `GET /api/statistics/aftermath?trigger=&outcomes=&language=` | The four days after a habit, for one to four series |
| `GET /api/statistics/progress?language=` | Every series, first 14 days against last 14, by area |
| `GET`, `PUT /api/statistics/start` | The start date: the one chosen or null, the first day with an entry, and the day counted from |
| `GET`, `POST /api/statistics/charts` | The charts of My charts in order; add a chart after the others |
| `PUT /api/statistics/charts/order` | Reorder the charts; every chart is named once |
| `PUT`, `DELETE /api/statistics/charts/:id` | Change or delete a chart |

## Learning

The Learning page at `/areas/learning` (ADR-0021) tracks series and books. Series come from TVmaze and books from Open Library, both without a key; only the API calls them, for a search, an addition or a refresh. What is added is stored with its episodes and cover, so the library works without network access. The findings on both services are in [docs/learning/external-catalogs.md](learning/external-catalogs.md).

| Variable               | Purpose                                                                                                                                                          |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `OPEN_LIBRARY_CONTACT` | Optional contact address sent to Open Library in the User-Agent, which raises its limit from 1 to 3 requests per second. Empty by default; never sent to TVmaze. |

| Route                                                  | Purpose                                                                                |
| ------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| `GET /api/learning/series/search?q=`                   | Search TVmaze; 503 `catalog_unavailable` when it cannot be reached                     |
| `GET`, `POST /api/learning/series`                     | Library with progress; add a series with all its episodes and its poster               |
| `GET`, `PUT`, `DELETE /api/learning/series/:id`        | Detail, status, removal with its episodes, viewings and poster                         |
| `POST /api/learning/series/:id/refresh`                | Update the episode list from TVmaze, viewings untouched                                |
| `POST /api/learning/series/:id/viewings/next`          | Mark the episode after the latest viewing as watched                                   |
| `POST /api/learning/series/:id/viewings`               | Record a viewing of a chosen episode                                                   |
| `PUT`, `DELETE /api/learning/viewings/:id`             | Edit or delete a viewing                                                               |
| `GET /api/learning/books/search?q=&language=`          | Search Open Library, preferring the edition in the language                            |
| `GET`, `POST /api/learning/books`                      | Shelf; add a book from the catalog or entered by hand                                  |
| `GET`, `PUT`, `DELETE /api/learning/books/:id`         | Detail with pages read per day, description and status, removal                        |
| `PUT`, `DELETE /api/learning/books/:id/progress/:date` | Enter, edit or delete the current page of a log day                                    |
| `GET /api/learning/days/:date`                         | Episodes and pages of a day, the next episode per watched series, the books being read |
| `PUT /api/learning/books/:id/cover`                    | Replace the cover with an uploaded JPEG, PNG or WebP image of 2 MB at most             |
| `GET /api/learning/covers/:id`                         | A stored poster or cover                                                               |

A series stores the larger TVmaze poster, and the 210 × 295 one only when the larger cannot be fetched; refreshing a series replaces its poster. A book whose edition has no cover takes the cover of another edition of the same work. "Change cover" in the book panel uploads an image, shrunk in the browser to 1200 pixels on its longest side.

### Videos

A YouTube video watched in full is one entry of the "Videos" view (ADR-0037). Pasting a link shows a preview with an Add button; `youtube.com/watch?v=`, `youtu.be/`, `youtube.com/shorts/` and `m.youtube.com` are accepted, extra parameters are ignored, and anything else is refused with its reason. Only the API asks YouTube, and only for that preview:

| Level                               | When                                                                                          | What is typed                           |
| ----------------------------------- | --------------------------------------------------------------------------------------------- | --------------------------------------- |
| YouTube Data API v3 (`videos.list`) | `YOUTUBE_API_KEY` is set and YouTube accepts it                                               | Nothing                                 |
| YouTube's public oEmbed endpoint    | No key, a refused key, a used-up quota, no answer in 5 seconds, or a video without a duration | The duration                            |
| Neither answers                     | No network, or details YouTube does not share                                                 | The title, the channel and the duration |

The preview says which case applies. The key travels in a request header, never in an address, and is never sent to the browser or written to a log. Thumbnails are loaded by the browser from `i.ytimg.com`. A video watched again is another entry. Entries are listed by date or grouped by channel (by the channel identifier when the Data API gave it, by name otherwise), and an entry opens a panel where its day and duration are edited, words are added and "Open on YouTube" opens the video in a new tab.

The weekly English total adds the video time of the ISO week to its series time, each viewing with English audio counting 40 minutes, against the goal `weeklyEnglishHours` (5 hours when empty, half an hour to 100 hours).

| Variable          | Purpose                                                                                                          |
| ----------------- | ---------------------------------------------------------------------------------------------------------------- |
| `YOUTUBE_API_KEY` | Optional YouTube Data API v3 key. When set, the duration of a video is filled in automatically. Empty by default |

| Route                                           | Purpose                                                                                                                                                         |
| ----------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/learning/videos/preview?url=`         | The video of a pasted link with what YouTube gave and why something is to be typed, or why the link is refused, or that YouTube does not know the video         |
| `GET`, `POST /api/learning/videos`              | The entries, most recent first, with their channel key and number of words, and the channels with their number of videos, total time and last day; add an entry |
| `GET`, `PUT`, `DELETE /api/learning/videos/:id` | An entry with its words and its address on YouTube; edit its day and duration; remove it with the sightings of its words                                        |
| `GET /api/learning/english-week?date=`          | The series time, the video time, their total and the goal of the ISO week of a day                                                                              |

### Vocabulary

Words and expressions met in an episode, a book or a video are kept with the meaning that fitted the scene (ADR-0022). Typing a word looks it up: senses, examples and phonetics come from FreeDictionaryAPI.com (Wiktionary), the French of a sense from Wiktionary when it has one and otherwise from a machine translation of its definition, and the pronunciation from Wikimedia Commons. Only the API calls these services. A word is stored with its chosen sense, its phonetics and its pronunciation file, so the vocabulary works without network access, and every meaning can be written by hand. The findings on the services are in [docs/learning/dictionary-services.md](learning/dictionary-services.md).

| Variable           | Purpose                                                                                                                                        |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `DEEPL_API_KEY`    | Optional DeepL API key. When set, DeepL translates the definitions instead of MyMemory, in one request per lookup. Empty by default.           |
| `MYMEMORY_CONTACT` | Optional email address sent to MyMemory, which raises its allowance from 5000 to 50,000 characters a day. Empty by default; unused with DeepL. |

| Route                                                  | Purpose                                                                                                 |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| `GET /api/learning/vocabulary/lookup?term=`            | Senses with their French, phonetics and pronunciation address; 503 `dictionary_unavailable`             |
| `GET /api/learning/vocabulary/words/match?term=`       | The stored word with that term, whatever its case, spaces and apostrophes, or none                      |
| `GET`, `POST /api/learning/vocabulary/words`           | Words, filtered by `q`, `seriesId`, `season`, `episodeId`, `bookId` or `videoId` and sorted; add a word |
| `GET`, `DELETE /api/learning/vocabulary/words/:id`     | A word with its senses and sightings; removal with everything                                           |
| `POST /api/learning/vocabulary/words/:id/senses`       | Another meaning of a stored word, with where it was met                                                 |
| `PUT`, `DELETE /api/learning/vocabulary/senses/:id`    | Edit a sense; remove it with its sightings, and the word with its last sense                            |
| `POST /api/learning/vocabulary/senses/:id/sightings`   | The same meaning met again                                                                              |
| `PUT`, `DELETE /api/learning/vocabulary/sightings/:id` | Edit the day, line, context note and page of a sighting; delete a sighting                              |
| `GET /api/learning/pronunciations/:id`                 | A stored pronunciation file                                                                             |
| `GET /api/learning/series/:id/vocabulary`              | The words of a series by season and episode: each sighting with its word and sense                      |
| `GET /api/learning/books/:id/vocabulary`               | The words of a book by page, those without a page last                                                  |

Each series and each book has its own vocabulary page, at `/areas/learning/series/:id/vocabulary` and `/areas/learning/books/:id/vocabulary`. `?episode=` opens the series page on an episode.

## Files

The Files page at `/files` (ADR-0031) browses and manages one folder of the server: the network drive of the home. The API reaches it through the file system only. The credentials of the share stay in the operating system (Windows holds them for the share today, the Raspberry Pi will mount the disk itself); LifeOS never stores them and never asks for them.

| Variable             | Purpose                                                                                                                                                                              |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `FILES_ROOT`         | Absolute path of the folder: a UNC path on Windows such as `\\host\share`, a local path on Linux. Empty by default: Files then says "Files are not set up" and everything else runs. |
| `FILES_CACHE_PATH`   | Folder of the thumbnail cache, `.cache/files-thumbnails` in the repository by default. It must be outside `FILES_ROOT`, otherwise Files stays "not set up".                          |
| `FILES_CACHE_MAX_MB` | Size limit of that cache, 500 by default. The oldest thumbnails are removed first.                                                                                                   |

Every path sent by the browser is relative to `FILES_ROOT` and refused when it leaves it: `..`, absolute paths, drive letters, UNC prefixes, reserved Windows names, and links or junctions that point outside. When the drive does not answer within 5 seconds, Files says "The drive can't be reached" and answers at once for the next 10 seconds.

### The Files lock

LifeOS has no login, so Files has a password of its own, stored as a salted scrypt hash.

- It is set in Settings, section "Files". The first password can only be set from the computer that runs the API; changing it later asks for the current one and works from any device.
- Opening Files asks for it once. A correct password opens a session held by a cookie (`HttpOnly`, `SameSite=Strict`) that lasts until the browser is closed and at most 7 days on the server. "Lock now" ends it. The cookie is not `Secure` because LifeOS is served over HTTP on the local network; add it when LifeOS moves behind HTTPS.
- A wrong password is answered after one second. From the fifth wrong password in a row a device is refused for 30 seconds, then twice as long each time, up to 15 minutes; a correct password resets it. Failures are counted per device.
- Without a session every route under `/api/files` answers 401.
- A forgotten password is replaced on the server with `npm run files:reset-password`: it asks for the new password twice, ends every session and clears the waiting times. There is no reset from the browser.

The API reads the address of a device from the connection. When the connection comes from a trusted proxy, it reads the last entry of `X-Forwarded-For` instead, and it ignores that header from any other connection. `TRUSTED_PROXY` lists the addresses of the trusted proxies, separated by commas; empty, it means the machine itself (any loopback address), which is what the development server looks like, and the development server sends the header. In production `TRUSTED_PROXY` is the fixed address of the reverse proxy of the stack, which overwrites the header with the address it sees; no device is then the machine itself, so the first Files password is set on the server with the reset command (`docs/operations/raspberry-pi.md`, step 11).

### What Files does

- List, create a folder, upload, download, rename, move, copy and delete. An upload is one request per file, streamed to disk, 10 GB at most per file. Nothing is ever replaced: an upload, a copy, a move or a restore whose name is taken keeps both (`report (2).pdf`); a rename or a new folder with a taken name is refused.
- Delete moves an item to the folder `.lifeos-trash` at the root of the drive, with a small record of where it was. The Trash view restores it or deletes it for good.
- Dot files, `Thumbs.db`, `desktop.ini`, `$RECYCLE.BIN` and `System Volume Information` are hidden unless "Show hidden" is on; the trash folder is never listed.
- Search looks for a name on the whole drive, or in the current folder and below when "This folder" is chosen, for 5 seconds and 200 results at most.
- Previews open in the preview pane when it is shown, otherwise full screen: images, PDF, video, audio and text up to 1 MB; anything else shows its name, size, date and "Download". Thumbnails of JPEG, PNG, WebP, GIF, AVIF and TIFF pictures of 64 MB at most are made on first view and kept in the cache folder; a changed picture gets a new one.
- The page is laid out as a file explorer: one click opens a folder or a file, a check box selects, and cut, copy and paste work between folders. Folders pinned to "Quick access" are stored by LifeOS, so they are the same in every browser; the view, the column widths and the panes are kept per browser.

| Route                                             | Purpose                                                                                 |
| ------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `GET /api/files-lock`                             | Whether the drive is set up, a password is set and this browser is unlocked             |
| `PUT /api/files-lock/password`                    | Set the first password (from the server itself) or change it                            |
| `POST`, `DELETE /api/files-lock/session`          | Unlock with the password; lock now                                                      |
| `GET /api/files/entries?path=&hidden=`            | The entries of a folder and the free space of the drive                                 |
| `GET /api/files/folders?path=&hidden=`            | The names of the folders of a folder, for the folder tree                               |
| `GET`, `POST /api/files/quick-access`             | The folders pinned to Quick access; pin a folder                                        |
| `PUT /api/files/quick-access/order`               | Reorder the pinned folders                                                              |
| `DELETE /api/files/quick-access/:id`              | Unpin a folder                                                                          |
| `GET /api/files/search?path=&q=&hidden=`          | Names that contain `q` in the folder and below                                          |
| `GET /api/files/content?path=&download=`          | A file, streamed, with range requests                                                   |
| `PUT /api/files/content?path=&name=`              | Upload one file into a folder; the body is the file, sent as `application/octet-stream` |
| `GET /api/files/thumbnail?path=`                  | The thumbnail of a picture                                                              |
| `GET /api/files/text?path=`                       | The text of a file of 1 MB at most                                                      |
| `POST /api/files/folders`, `/rename`              | Create a folder; rename an item                                                         |
| `POST /api/files/move`, `/copy`                   | Move or copy items into a folder                                                        |
| `POST /api/files/trash`                           | Move items to the trash                                                                 |
| `GET /api/files/trash`                            | The items of the trash                                                                  |
| `POST /api/files/trash/restore`                   | Put items back                                                                          |
| `DELETE /api/files/trash/:id`, `/api/files/trash` | Delete one item for good; empty the trash                                               |

## Road data

LifeOS reads the drives recorded by Dawarich 1.23.0, a self-hosted location history on the same Raspberry Pi (ADR-0040). It only reads, and stores nothing: answers are kept in memory for a few minutes at most. Today in the Atlas style shows them in the right rail, under the records, in "On the road": the day's track on a map, the distance and the time on the road, the stops, the week, the month and the year. The block follows the day shown, and is absent while Dawarich is not configured. Setting it up on the Pi is described in `docs/operations/raspberry-pi.md`, "Dawarich".

| Variable           | Purpose                                                                                                                                            |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DAWARICH_URL`     | The address of Dawarich, such as `http://<pi-address>:3000`. Without it, or without the key, the API starts normally and answers `not_configured`. |
| `DAWARICH_API_KEY` | The API key of the Dawarich account. Sent to Dawarich in the `Authorization` header only, never logged, never sent to the browser.                 |
| `ROAD_DATA_SOURCE` | `dawarich` by default; `demo` reads fictional drives in Christchurch, New Zealand, as the local preview does. Refused in production.                |
| `ROAD_MAP_FILE` | The map file, from the repository root or absolute. Empty by default: the track is then drawn on a plain background with "Map background not installed". |

| Route                       | Purpose                                                                                                                                                          |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/road/day/:date`   | The state of the day (`ready`, `empty`, `not_configured`, `unavailable` with its reason), and when read: the distance, the time on the road, the track, the stops, the cities, the week, the month and the year |
| `GET /api/road/map` | Whether a map is installed, with its version, its zooms and its bounds |
| `GET /api/road/map/tiles/:z/:x/:y` | A tile of the installed map |


The background of the map is a single file on the same Raspberry Pi (ADR-0041), so no outside service learns from the map where you drive. The map works offline and stays still. Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, prepared by [Protomaps](https://github.com/protomaps/basemaps); drawn with [MapLibre GL JS](https://github.com/maplibre/maplibre-gl-js) (BSD-3-Clause).
