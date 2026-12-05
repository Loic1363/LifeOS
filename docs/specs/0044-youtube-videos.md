Task 0044 — Learning: YouTube videos

Mode: plan first. Read the files listed in Context, then present and stop:
1. Your choices as a numbered list: data model and migration, the metadata service and its fallback, how videos count in the Learning score (with the exact rule used today for series), the weekly English total and its goal, the Learning page layout (where the paste field, the video list, the channels and the vocabulary go, in both themes and at 390 px), the demo data, tests.
2. Your questions as a separate numbered list.
Do not write any file before the plan is approved. A missing or unexpected prerequisite never stops the task: report it and continue.

Standing rules
1. Never run any git command, never create Git hooks. This includes read-only commands such as git status, git diff or git --version: none at all.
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

Context
- The project lead watches many English videos on YouTube, often more than series. Learning only knows series, books and vocabulary today, so his English time is underestimated.
- Read: docs/architecture.md, the Learning feature end to end (API, contracts, web), how series, episodes and their vocabulary are stored and shown, how the Learning pillar of the evolution score counts series, the goals ("Edit goals"), the existing outbound services (Open Library, DeepL, MyMemory) and how their settings are configured, the preview launcher's environment and demo data (Task 0042), docs/operations/raspberry-pi.md.
- Data safety: never run a migration or any database command against "lifeos". Pass database URLs in a way that apps/api/prisma.config.ts cannot override with the root .env, and check the target database name before any command that writes. Use lifeos_test, lifeos_preview or your own scratch database. Never open or print .env. Never query port 4000.

Part A — Adding a video
1. On the Learning page, a field accepts a pasted YouTube link. Accepted forms: youtube.com/watch?v=, youtu.be/, youtube.com/shorts/, m.youtube.com, music is not in scope; extra parameters (time, playlist, tracking) are ignored. Anything else gets a clear message.
2. The API fetches the video's title, channel, duration and thumbnail, and the web shows a preview (thumbnail, title, channel, duration) with an Add button. Adding means the video was watched in full, on today's date by default; the date can be changed to an earlier day.
3. A video already watched shows "Already watched on <date>" in the preview; adding it again is allowed (a rewatch counts again).
4. A video entry can be edited (date, duration) and deleted.

Part B — Metadata service
1. Server side only. Primary source: the YouTube Data API v3 (videos.list with snippet and contentDetails), with a key read from a new setting YOUTUBE_API_KEY.
2. Fallback, when the key is missing, invalid, over quota or YouTube does not answer: YouTube's public oEmbed endpoint for title, channel and thumbnail; the preview then asks for the duration before Add is enabled. Report every case with a clear message, never a raw error.
3. Timeouts and errors are logged without the key. The key never reaches the web app, logs, reports or the repository.
4. The preview launcher blanks YOUTUBE_API_KEY like the other outbound settings.

Part C — Lists and channels
1. A list of all videos, most recent first, with thumbnail, title, channel, duration, date and the number of vocabulary words.
2. Channels grouped like series: per channel, the number of videos, total time and last watched date.
3. Vocabulary words can be attached to a video exactly as they are to an episode, and are shown with their video.

Part D — Score and weekly English total
1. Videos count in the Learning pillar by their duration, with the same weight per minute as series. If series are counted per episode today, present the equivalence you propose in the plan and stop: that is an architecture question.
2. A weekly English total adds series time and video time, shown on the Learning page with a goal. The goal defaults to 5 h per week and is editable in "Edit goals".
3. No change to the other pillars or to past weeks other than adding the new videos' time.

Part E — Demo data and documentation
1. The preview demo data gains about ten fictional videos over the 120 days, from three or four fictional channels, some with vocabulary. No real channel or video name.
2. docs/operations/raspberry-pi.md: how to set YOUTUBE_API_KEY on the Raspberry Pi and what happens without it. Do not describe how to create the key; the project lead receives that separately.
3. docs/ideas.md: adding a video by sharing from the phone; recognising a pasted YouTube link outside the Learning page.

ADR to record verbatim

--- BEGIN ADR-0037 ---
# ADR-0037 — YouTube videos in Learning

## Status
Accepted

## Context
The project lead watches many English videos on YouTube, often more than series, and Learning did not count them. Adding a video must take one pasted link. YouTube's public oEmbed endpoint gives a video's title, channel and thumbnail without a key, but not its duration; the YouTube Data API v3 gives the duration and needs an API key.

## Decision
Videos are a Learning source next to series and books. Each entry is one video watched in full on one day, with its YouTube id, title, channel, duration and thumbnail address. The API fetches metadata server side from the YouTube Data API v3 with a key read from the YOUTUBE_API_KEY setting, and falls back to oEmbed when the key is missing or the call fails, in which case the duration is entered by hand. Videos count in the Learning pillar by their duration, with the same weight per minute as series. Vocabulary words can be attached to a video as they are to an episode. A weekly English total adds series and video time against an editable goal, 5 hours by default.

## Consequences
LifeOS depends on one more outside service, used only when a video is added; without a key it keeps working with a manual duration. The key lives only in the server's environment. Thumbnails are loaded from YouTube's image host by the browser. Rewatches are separate entries and count again.
--- END ADR-0037 ---

Acceptance criteria
1. Pasting a link of each accepted form shows the preview and adds the video; other links show a clear message.
2. With a working key the duration is automatic; with no key, a bad key or no network, the video can still be added with a typed duration, and the message says why.
3. The video list, the channels and the vocabulary per video work in both themes, at 1920 and 390 px.
4. The Learning score and the weekly English total include videos by duration, with tests; other pillars unchanged.
5. The key never appears in the web app, logs, reports or repository.
6. "lifeos" is untouched (row counts and migration level before and after, reported).
7. Screenshots of the Learning page with demo videos at 1920 and 390 px in both themes, plus the preview before Add and the no-key fallback.
8. Build, lint, format:check, test and test:integration pass; the report gives real counts.

Out of scope
- Sharing from the phone; recognising links outside the Learning page; playlists; any other video site.
- Any change to the Today hero or to the Source style.
- Any version change (the release step does it).

Save this spec verbatim in docs/specs/0044-youtube-videos.md, write the report in docs/reports/0044-youtube-videos.md, and print the full report at the end.

Plan approved with the following decisions.

1. Equivalence: 40 minutes of video = 1 episode, not 60. A video adds duration / 40 min to the English episodes criterion on its log day. The episode goal, the cap, the points formula and the series rule are unchanged, so past weeks only gain video time. The weekly English total also counts each English-audio episode viewing as 40 minutes. Put the 40 in one named domain constant with its tests.
2. Two goals: agreed. "English episodes a week" stays the score target; "English time a week" (default 5 h) is used only for the weekly total.
3. Language: every video counts as English; no language field.
4. Working key: none exists yet. Prove the working-key level with canned answers and a fake YouTube in tests, and say so in the report.
5. Preview launcher: let the preview reach YouTube so the real flow can be tried locally. Pass YOUTUBE_API_KEY from .env when present instead of clearing it, and let www.googleapis.com and www.youtube.com through the closed proxy (exact hosts only, nothing else). Every other outbound setting stays cleared. Tests for both. Record this as a deviation from Task 0042 in the report.
6. Channels: store the YouTube channel id when the Data API gives it (nullable column) and group by channel id when present, by name otherwise. The group heading shows the most recent name.
7. Add an "Open on YouTube" link in the video panel (https://www.youtube.com/watch?v=<id>, opens in a new tab). The other proposals stay for later.
8. Everything else as planned: the three metadata levels, the key in the X-Goog-Api-Key header, the routes, the Videos view and its two groupings, the weekly band, vocabulary per video, the demo data in the preview and in db:seed, the data-safety rules (no inline URL with the Prisma CLI, lifeos read-only counts only).

Proceed with implementation, phases as planned, progress file updated after each phase.
