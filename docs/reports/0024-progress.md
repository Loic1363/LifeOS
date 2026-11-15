# Progress 0024 — Gym

Resume from this file and `docs/specs/0024-gym.md` (spec and plan approval).

## Decisions fixed by the approved plan
- Gym accent `#6e9d0e` (the moss `#6f9d0e` is 44.92 from Learning gold, under the threshold of 45; `#6e9d0e` is the closest passing value: 45.3 from Learning, 45.3 from the positive green, 3.23 : 1 on white), edge `#4d6f06`, tint `#f6fbe9`, tint line to choose. Token test threshold: ΔE (CIE76) ≥ 45.
- Generator `apps/web/scripts/gym-figures/` (`npm run figures -w @lifeos/web`), output `apps/web/src/ui/GymFigure/figures/*.svg` and `apps/web/src/style/figures/gym-figures.css`, drift test.
- `GymFigure` in ui: `figure`, `size` sm 64 / lg 240, `animated` ("always", "hover", "never"); 64 px still in lists, animated on hover and focus; always animated in the style guide.
- Curl: dumbbell only has to be drawn over the leg, never hidden behind it.
- Tables `gym_exercise`, `gym_routine`, `gym_routine_exercise`, `gym_workout`, `gym_set`; migration `20261115190000_gym` with six built-in rows, `goals.weekly_gym_sessions` (1–7), `calendar.includes_workouts`.
- Reps per side: stored per side, field labelled "per arm", shown "20 reps · 10 per arm".
- Workout panel has an optional duration in minutes.
- Health: five criteria of 80; alcohol 40/24/16; weight plan 80/64/56/40/24/0.

## Phase 0 — done (16:04–16:10, Sunday 15 November 2026)
- Stopped the project lead's `npm run dev:api` tree at his request (`taskkill /PID 24992 /T /F`); terminal 10584 and web server 5173 (29560) left alone.
- `lifeos` read-only at 16:04: 10 migrations; day_log 262, drink_serving 10, drink_time 7, goals 1, garmin_daily_summary 210, garmin_sleep 200, garmin_activity 8, garmin_sync 20, calendar 1, calendar_event 1, learning_series 1, learning_episode 202, learning_viewing 1, learning_book 1, learning_reading_progress 0, learning_cover 1, learning_word 3, learning_sense 3, learning_sighting 3, learning_word_audio 2, outing 1, outing_person 0, person 0.
- Written: `docs/specs/0024-gym.md`, `docs/decisions/ADR-0025-gym-workouts-and-the-health-pillar.md`, this file.
- Test counts at the start (Report 0023): contracts 15 / 210, api 100 / 1667, web 74 / 1634, integration 12 / 167.

## Next step
Phase 1: figures (generator, corrections with tests, generated SVGs and stylesheet), gym area colour and tokens, `GymFigure`, style guide section.
