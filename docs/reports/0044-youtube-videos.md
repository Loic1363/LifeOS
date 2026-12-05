# Report 0044 — Learning: YouTube videos

## Status

Done. YouTube videos are a Learning source: a pasted link is previewed and added, videos are listed by date or by channel, words can be attached to a video, and video time counts in the Learning score and in a new weekly English total with its own goal.

| Acceptance criterion | Result |
| --- | --- |
| 1. Each accepted link form shows the preview and adds the video; other links get a clear message | Met. Five forms in the domain, HTTP and browser tests, and tried against the real YouTube; four refusals each with its sentence |
| 2. Automatic duration with a working key; typed duration with no key, a bad key or no network, with the reason | Met, with one limit: no key exists, so the working-key level is proven with canned answers and a fake YouTube, as decided. No key, a wrong key and no network were run against the real services |
| 3. List, channels and vocabulary per video in both themes at 1920 and 390 px | Met, see Screenshots |
| 4. Score and weekly English total include videos by duration, with tests; other pillars unchanged | Met |
| 5. The key never appears in the web app, logs, reports or repository | Met, see "The key" |
| 6. `lifeos` untouched | Met: 22 migrations and the same row counts before and after |
| 7. Screenshots | 19 files in `docs/reports/0044-youtube-videos/` |
| 8. Build, lint, format:check, test and test:integration pass | Met, see Checks |

## To try it

`local-reset.cmd`, then `local.cmd`, then Learning → Videos. Your existing `lifeos_preview` already holds demo data, so `local.cmd` alone migrates it and keeps it as it is, without the demo videos; the reset loads them. Pasting a real link works in the preview, since it may now reach YouTube.

## Decisions of the approval, as applied

| Decision | Where |
| --- | --- |
| 40 minutes of video = 1 episode | `EPISODE_EQUIVALENT_MINUTES` in `apps/api/src/domain/learning/english-time.ts`, the only place the number lives; used by the score criterion and by the weekly total. The web reads it from the answer of `GET /api/learning/english-week` |
| Two goals | `weeklyEnglishEpisodes` is unchanged and stays the score target. `weeklyEnglishHours` (5 when empty, 0.5 to 100, one decimal) is read only by the weekly total. "Edit goals" has "English time a week" |
| Every video counts as English | No language field |
| Working key proven with canned answers | `youtube-clients.spec.ts`, `videos.controller.spec.ts`, and one live run with a canned Data API (see "Live run") |
| Preview launcher reaches YouTube | `NO_PROXY` gains `www.googleapis.com` and `www.youtube.com`; `YOUTUBE_API_KEY` is not in the cleared list. See Deviations |
| Channel identifier | `learning_video.channel_id`, nullable; grouping by identifier, by name otherwise; the heading shows the most recent name |
| "Open on YouTube" | In the video panel, `https://www.youtube.com/watch?v=<id>`, new tab, `rel="noreferrer"` |

## What was built

### Part A — Adding a video

- The link rule is one domain module, `youtube-link`. Accepted: `youtube.com/watch?v=`, `youtu.be/`, `youtube.com/shorts/`, on `youtube.com`, `www.youtube.com` and `m.youtube.com`, with or without `https://`; every other parameter is ignored. Refused, each with its own sentence: text that is not a link, another site, YouTube Music, a YouTube link that is not one video (playlist, channel, search, embed).
- The web sends the pasted text to `GET /api/learning/videos/preview?url=`, so the rule exists once. The answer is a preview, a refusal with its reason, or "YouTube doesn't know this video, or it is private".
- The preview card shows the thumbnail, title, channel and duration, "Already watched on <date>" when it applies, "Watched on" (today by default, today at most) and Add. Adding sends what the preview showed, so no second call goes to YouTube.
- A video watched again is another entry and counts again.
- The video panel edits the day and the duration and removes the entry after a confirmation that names its word sightings.

### Part B — Metadata service

| Level | When | What the preview asks | The preview says |
| --- | --- | --- | --- |
| YouTube Data API v3 | A key is set and the call succeeds | Nothing | — |
| | The video has no duration, such as a live one | The duration | "YouTube gives no duration for this video, as for a live one." |
| oEmbed | No key | The duration | "No YouTube key is set, so YouTube gives no duration." |
| | Key refused (400, 401, 403) | The duration | "YouTube refused the key of LifeOS, so it gives no duration." |
| | Quota used up (403 with a quota reason, or 429) | The duration | "Today's YouTube allowance is used up, so it gives no duration." |
| | No answer in 5 seconds, or a server error | The duration | "YouTube didn't answer in time for the duration." |
| Neither | oEmbed cannot be reached | Title, channel, duration | "YouTube can't be reached." |
| | oEmbed answers 401 or 403 | Title, channel, duration | "YouTube doesn't share the details of this video." |

Each sentence ends with what to type. In the last two cases the thumbnail address is derived from the video identifier.

### Part C — Lists and channels

- The Videos view (`?view=videos`) is the fourth view of Learning: Series, Videos, Books, Vocabulary.
- By date: every entry, most recent first, with thumbnail, title, channel, duration as YouTube writes it, day and number of words.
- By channel: one group per channel, ordered by last watched, its heading giving the number of videos, the total time and the last day. A group opens on its videos.
- A word is attached from "+ Word" in the video panel, which lists the words of the video. The Vocabulary view names the video of a word and offers it under "Met in"; the word panel opens the video.

### Part D — Score and weekly English total

Rule for series, unchanged: each viewing with English audio counts 1 on its log day; each ISO week of the 30 days counts at most `weeklyEnglishEpisodes` (5 by default); points are 120 × capped total ÷ window target.

A video adds `duration ÷ 40 min` to the same count on its day, before the weekly cap. Examples from the tests:

| Case | Result |
| --- | --- |
| A 20-minute video alone in the window | count 0.5, 2.8 of 120 points |
| 40 minutes of video against one episode in the same week | the same points |
| 4 episodes and a 2-hour video in one week, goal 5 | count 7, capped at 5 |
| 2 episodes in each of four weeks, then 1 hour of video in the last | capped total 8 → 9.5; window target, goal and maximum unchanged |
| Videos added to the best-habits fixture | Health and Social pillars identical, the total rises by the criterion's points only |

The count of the criterion is rounded to a whole number in the answer of `GET /api/score`, so the contract and the Today hero are untouched; the points use the exact value.

The weekly English total (`GET /api/learning/english-week`) covers the ISO week: viewings with English audio × 40 min, plus video time, against the goal. It is shown as a band on the Series and Videos views: "2 h 27 min of 5 h", a progress track, "Series 2 h (3 episodes) · Videos 27 min (2 videos)" and "An episode counts as 40 min".

Experience points follow the score for the days not yet frozen. Traits, achievements, missions and plan evidence do not read videos.

### Part E — Demo data and documentation

- Preview: ten entries of nine fictional videos from four fictional channels over the 120 days, one watched twice, one channel without an identifier, and five words in three of the videos.
- `db:seed`: three fictional videos of two fictional channels. The fresh-start integration test requires every table to hold rows.
- `docs/operations/raspberry-pi.md`, "The YouTube key": what each state of the setting does, how to set, change or remove it, how to check, and that a line written before the version is installed is used with no command.
- `docs/ideas.md`: sharing from the phone; recognising a pasted link outside Learning.
- Also updated: `docs/architecture.md` ("Learning: videos", the score table), `README.md`, `.env.example`, `infra/.env.production.example`, `infra/compose.prod.yaml`.

## The key

- Read from `YOUTUBE_API_KEY` by `interface/configuration/video-configuration`. A value with a space or over 120 characters stops the API at start with a message that names the variable and not the value, as for `DEEPL_API_KEY`.
- Sent in the request header `X-Goog-Api-Key`, never in an address. The canned Data API of the live run recorded `keyInAddress: false, keyInHeader: true`.
- A failed call is logged as the service, the video identifier and a short reason built from the HTTP status and one reason word. The text of an error is never used; a test feeds the client failures that quote the key and checks that nothing reported contains it.
- Scans at the end: the three API logs of the live runs with a key hold it 0 times; the web bundle holds none of `X-Goog-Api-Key`, `YOUTUBE_API_KEY`, `googleapis`; no key-shaped string is in the repository (the test fixtures use `fake-youtube-key-for-the-tests`).

## Live run

On a scratch PostgreSQL 18.6 on port 5433 (removed at the end), loaded with the preview demo data through the preview's own commands, the API on port 4100 started with exactly the launcher's environment, the web app on 5174, headless Edge 158.

| Check | Result |
| --- | --- |
| Launcher network, with Node 26.13.1 | `www.youtube.com` and `www.googleapis.com` reached; `youtube.com`, `m.youtube.com`, `music.youtube.com`, `googleapis.com`, `youtube.googleapis.com`, `api.tvmaze.com` and `i.ytimg.com` refused |
| No key, real YouTube | The five accepted forms previewed through oEmbed with "no key"; the four other links refused with their reason; an identifier of zeros answered "unknown video" |
| Wrong key, real Data API | 400 `badRequest` → "YouTube refused the key", oEmbed used, one warning per call, the key absent from the log |
| No route to YouTube | Title, channel and duration asked; two warnings, the key absent |
| Working key, canned Data API | Duration 9:41 shown without being asked, Add ready at once, the entry grouped under its channel identifier |
| In the browser, real video, no key | Pasted `youtu.be/…?si=…&t=3`: preview with the real thumbnail, Add disabled, duration typed, added, row shown, pasted again "Already watched on 5 Dec 2026", panel opened, duration edited, removed after confirmation, a playlist link refused. No console error |
| Vocabulary | A word attached to a video through the API, shown in its panel, kept with 0 sightings after the video was removed; "Met in" offers the three videos with words; the word panel opens the video |
| Goal | Saving 3.5 changes the goal of the week band; restored |
| Score | An 80-minute video raised the count of English episodes from 15 to 17. The points stayed at 120: with the preview data the criterion is already at its weekly cap (goal 3, three episodes a week). The uncapped cases are in the tests |

Not seen live: a used-up quota, a video without a duration, and oEmbed's 401 for a video whose details are withheld. They rest on the tests.

## Findings

1. **Series were scored per episode and no episode duration is stored.** Settled by the approval at 40 minutes.
2. **The demo thumbnails are placeholders.** For an identifier it does not know, YouTube's image host answers a small stand-in picture. `ui/VideoThumbnail` shows a neutral tile in that case and when the image fails; a real video shows its picture (`preview-no-key-1920.png`).
3. **On the Pi, thumbnails need the browser to reach `i.ytimg.com`.** This is what ADR-0037 says. A device with access to the Pi but not to the internet sees the neutral tile.
4. **A video without a channel identifier joins the identified channel of the same name.** Without a key, entries have no identifier; once a key is set, new entries have one. Grouping strictly "by identifier, by name otherwise" would have shown such a channel twice. Two channels that both have identifiers stay apart even with the same name.
5. **The hero's label "English episodes" now also covers videos.** The Today hero was out of scope; see Proposals.
6. **The API unit tests never reach a database.** The test API points its client at a closed port; this showed when the new repository was not yet replaced by its fake.
7. **A `pg` deprecation warning** ("client.query() when the client is already executing a query") appears when the preview demo data is loaded. The video seeding runs its queries one after the other; I did not look for its origin.

## Deviations

1. **Preview launcher, against Task 0042.** Task 0042 kept every outbound call switched off, and this spec's Part B.4 asked to blank `YOUTUBE_API_KEY`. By decision 5 of the approval the launcher now keeps the key of `.env` and lets `www.googleapis.com` and `www.youtube.com` through, by exact name. Every other outbound setting is still cleared and every other host still refused; tests cover both and the README says so.
2. **A sixth reason, `details_withheld`.** The plan had five. oEmbed answers 401 or 403 for some videos; without it the preview would have said "YouTube can't be reached", which is false.
3. **Channel grouping**, finding 4.
4. **A typed duration** is written as YouTube shows it (`12:34`, `1:02:45`); a plain number is read as minutes.
5. **`weeklyEnglishHours` has a step of 0.1**, as the other decimal goals, where half hours would have been enough.

## Data safety

- `lifeos`, read-only counts in one read-only transaction, before (5 December 2026, 11:24 UTC) and after (12:09 UTC): 22 finished migrations, latest `20261201180000_interface_style`, 49 tables, 1953 rows, identical line for line.

  `_prisma_migrations` 22 · `app_settings` 1 · `calendar` 1 · `calendar_event` 1 · `day_log` 266 · `drink_serving` 18 · `drink_time` 23 · `files_lock` 1 · `files_lock_failure` 0 · `files_quick_access` 0 · `files_session` 1 · `fresh_start` 0 · `garmin_activity` 8 · `garmin_daily_summary` 214 · `garmin_sleep` 204 · `garmin_sync` 31 · `goals` 1 · `gym_exercise` 6 · `gym_routine` 0 · `gym_routine_exercise` 0 · `gym_set` 3 · `gym_workout` 1 · `instant_correction` 0 · `learning_book` 1 · `learning_cover` 1 · `learning_episode` 202 · `learning_reading_progress` 0 · `learning_sense` 3 · `learning_series` 1 · `learning_sighting` 3 · `learning_viewing` 1 · `learning_word` 3 · `learning_word_audio` 2 · `milestone_achievement_tier` 60 · `milestone_coin_entry` 61 · `milestone_coin_shown` 61 · `milestone_daily_xp` 394 · `milestone_level_up` 9 · `milestone_mission` 9 · `milestone_reward_state` 1 · `milestone_trait_week` 336 · `outing` 1 · `outing_person` 0 · `person` 0 · `plan` 0 · `plan_occurrence` 0 · `profile` 1 · `profile_photo` 0 · `tracking_start` 1

- Before any command that writes, the Prisma CLI was asked read-only (`migrate status`) which database it names: `lifeos_test` at 127.0.0.1:5432 for the integration set-up, then the scratch server at 127.0.0.1:5433 for the live run. On Node 26.13.1 a `DATABASE_URL` already set wins over the root `.env` that `prisma.config.ts` loads; this was checked with a scratch env file, not with `.env`.
- The migration `20261205120000_learning_videos` was applied to `lifeos_test` (by the integration set-up) and to `lifeos_preview` on the scratch server only. It is additive: one table, one nullable column on `learning_sighting` with its check rewritten, one nullable column on `goals`.
- `.env` was never opened or printed. Port 4000 was never queried.

## Your processes and data

- Docker Desktop was not running: I started it and the development database (`npm run db:up`). Both are still running.
- Nothing listened on 4000 or 5173 at the start or before the builds. My API (4100) and web app (5174) are stopped, the headless browsers closed, the scratch database container removed.
- `lifeos_test` is at 23 migrations and was emptied by the integration tests, as usual.
- Your `lifeos_preview` on the development server was not touched; see "To try it".

## Tests

| Suite | Files | Tests |
| --- | --- | --- |
| `@lifeos/contracts` | 27 | 422 passed |
| `@lifeos/api` | 267 | 4151 passed, 2 skipped |
| `@lifeos/web` | 177 | 3359 passed (3259 in Report 0043) |
| `@lifeos/updater` | 11 | 199 passed |
| `@lifeos/release` | 1 | 18 passed |
| `test:integration` | 35 | 395 passed |

New test files: `videos.spec.ts` (contracts); `youtube-link`, `video-duration`, `video`, `video-channels`, `english-time`, `preview-video`, `manage-videos`, `get-english-week`, `youtube-clients`, `video-configuration`, `videos.controller` specs and `prisma-video-repository.integration.spec.ts` (API); `videos.test.ts`, `video-view.test.ts`, `video-length.test.ts`, `learning-videos.test.tsx` (web). Existing files gained tests for the criterion with videos, the pillars, the new goal, the video place of a word, the preview launcher, the demo data, the thumbnail, the goals panel and the Learning address.

## Checks

| Command | Result |
| --- | --- |
| `npm run build` | Pass |
| `npm run lint` | Pass |
| `npm run format:check` | Pass |
| `npm run test` | Pass, counts above |
| `npm run test:integration` | Pass, on `lifeos_test` |
| Production stack definition | `docker compose config` with placeholder values: `YOUTUBE_API_KEY` reaches the `api` service only |

No production image was built and nothing was run on the Pi.

## Screenshots

In `docs/reports/0044-youtube-videos/`, with the preview demo data:

| File | Content |
| --- | --- |
| `learning-videos-{1920,390}-{light,dark}.png` | The Videos view, by date |
| `learning-videos-by-channel-{1920,390}-{light,dark}.png` | Grouped by channel, the first group open |
| `video-panel-{1920,390}-{light,dark}.png` | The panel of a video with a word |
| `preview-with-key-{1920,390}.png` | The preview before Add with a working key: canned Data API, fictional video |
| `preview-no-key-{1920,390}.png` | The no-key fallback against the real YouTube, with a real public video |
| `vocabulary-of-a-video-1920.png` | The Vocabulary view filtered by a video |
| `learning-series-with-week-1920.png` | The week band on the Series view |
| `goals-english-time-1920.png` | "English time a week" in the goals panel |

## Files

- **Contracts**: `learning/videos.ts` (new), `learning/vocabulary.ts`, `goals/goals.ts`, `index.ts`.
- **API, new**: `prisma/migrations/20261205120000_learning_videos`; `domain/learning/{youtube-link,video-duration,video,video-channels,english-time}.ts`; `application/learning/{video-repository,video-metadata,preview-video,manage-videos,get-english-week}.ts`; `infrastructure/youtube/{youtube-http,youtube-data-client,youtube-oembed-client,create-video-sources}.ts`; `infrastructure/database/prisma-video-repository.ts`; `interface/configuration/video-configuration.ts`; `interface/learning/{videos.controller,video-response}.ts`.
- **API, changed**: `prisma/schema.prisma`; `domain/goals/goals.ts`; `domain/score/{english-episodes-criterion,evolution-score}.ts`; `domain/learning/{vocabulary,vocabulary-list,vocabulary-places}.ts`; `domain/fresh-start/counted-history.ts`; `domain/milestones/{life-history,achievements/families/learning}.ts`; `application/{score/score-sources,milestones/life-history-reader,learning/manage-vocabulary,learning/vocabulary-repository}.ts`; `application/demo/{demo-learning,demo-vocabulary,demo-data-seeding,demo-data-summary,generate-demo-data}.ts`; `infrastructure/database/{prisma-vocabulary-repository,prisma-goals-repository,fresh-start-tables}.ts`; `interface/{learning/learning.module,learning/vocabulary.controller,score/score-response,score/score-repositories.provider,goals/goals-mapping,configuration/configuration.module,repository/repository.module,validation/contract-pipes,demo/demo-data-database}.ts`; `scripts/demo-seed.ts`; `scripts/preview/{preview-environment,demo/preview-learning,demo/preview-demo-data}.ts`; the test helpers under `apps/api/test`.
- **Web, new**: `data/endpoints/video-endpoints.ts`, `data/queries/video-queries.ts`, `style/format/videos.ts`, `ui/VideoThumbnail/`, `features/learning/{video-view,video-length}.ts`, `features/learning/{VideoAdd,VideosLibrary,VideoPanel,EnglishWeekBand,WatchedOnField}.tsx`, `features/learning/videos.module.css`.
- **Web, changed**: `data/{index,queries/query-keys,endpoints/vocabulary-endpoints}.ts`, `style/{index,tokens/scale}.ts`, `ui/index.ts`, `features/style-guide/LearningSection.tsx`, `features/learning/{LearningPage,VocabularyView}.tsx`, `features/learning/{add-word,vocabulary-view}.ts`, `features/goals/{GoalsPanel.tsx,goals-draft.ts,goals-summaries.ts}`, `app/LearningRoute.tsx`, the fakes under `apps/web/test`.
- **Infra and docs**: `infra/compose.prod.yaml`, `infra/.env.production.example`, `.env.example`, `README.md`, `docs/architecture.md`, `docs/operations/raspberry-pi.md`, `docs/ideas.md`, `docs/decisions/ADR-0037-youtube-videos-in-learning.md`, `docs/specs/0044-youtube-videos.md`.

## Phases

Recorded on 5 December 2026:

| Phase | Ended |
| --- | --- |
| Spec, ADR-0037, start of the implementation | 11:56 |
| Contracts, API (domain to interface), migration, demo data; unit and integration tests green | 12:29 |
| Preview launcher; web app; web tests, lint and format green | 12:50 |
| Documentation, production settings, live run, screenshots, final checks | 13:09 |

The progress file `docs/reports/0044-progress.md` is folded into this report and deleted.

## Proposals for later specs

1. Rename the hero criterion "English episodes" now that it counts videos, and show its time.
2. Videos on Today's day list and in the entry panel.
3. Videos in missions, achievements, the Learning trait and plans.
4. Real episode lengths from TVmaze for the weekly series time, instead of 40 minutes each.
5. Thumbnails stored by LifeOS, as covers are, so that they show without internet access and nothing is loaded from YouTube by the browser.
6. Open a channel on its own, or filter the list by channel.
7. A chart of English time per week on Learning.
8. A reference note on the YouTube services, like `docs/learning/external-catalogs.md`, once a real key has shown the quota and no-duration answers.
