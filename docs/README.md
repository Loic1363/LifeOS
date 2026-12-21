# LifeOS documentation

LifeOS is a self-hosted dashboard for health, habits and learning, built to run on one Raspberry Pi on a private network. This page lists every document of the repository: start with Getting started to run it, Architecture to understand it, and Operations to install it.

## Getting started

- [Local preview](development.md#local-preview): run LifeOS on a Windows computer with fictional demo data by double-clicking `local.cmd`.
- [Development commands](development.md#commands): every `npm run` command, with the prerequisites, the setup and the demo data around it.
- [Features in detail](features.md): what each area does, the settings it reads and the routes of its API.

## Community

- [Code of conduct](../CODE_OF_CONDUCT.md): the Contributor Covenant, for everyone taking part.
- [Security policy](../SECURITY.md): the supported version, how to report a vulnerability privately and what is in scope.
- [Accessibility](../ACCESSIBILITY.md): what LifeOS supports today for keyboard, focus, motion, contrast and phone layouts, and its known limits.

## Architecture

- [Architecture](architecture.md): constraints, repository layout, the layers of the API and the web app, and how each area is built.
- [Architecture diagram](images/architecture.svg): the Docker stack on the Raspberry Pi, its layers and the outside services.

## Decisions

- [ADR-0001 — English-only product and repository](decisions/ADR-0001-english-only.md)
- [ADR-0002 — Repository workflow and conventions](decisions/ADR-0002-repository-workflow.md)
- [ADR-0003 — Local hosting on a Raspberry Pi 5](decisions/ADR-0003-raspberry-pi-local-hosting.md)
- [ADR-0004 — Garmin data through manual export](decisions/ADR-0004-garmin-manual-export.md)
- [ADR-0005 — Technology stack](decisions/ADR-0005-technology-stack.md)
- [ADR-0006 — Database administration through Adminer](decisions/ADR-0006-database-administration.md)
- [ADR-0007 — Design system](decisions/ADR-0007-design-system.md)
- [ADR-0008 — Icon family](decisions/ADR-0008-icon-family.md)
- [ADR-0009 — Daily log model](decisions/ADR-0009-daily-log-model.md)
- [ADR-0010 — Web data access and daily entry](decisions/ADR-0010-web-data-and-entry.md)
- [ADR-0011 — Charts and weight plan](decisions/ADR-0011-charts-and-weight-plan.md)
- [ADR-0012 — Text typeface](decisions/ADR-0012-typeface.md)
- [ADR-0013 — Weight trend and projection](decisions/ADR-0013-weight-trend.md)
- [ADR-0014 — Area markers and a single typeface](decisions/ADR-0014-area-markers-and-single-typeface.md)
- [ADR-0015 — Garmin data through the Personal API](decisions/ADR-0015-garmin-personal-api-sync.md)
- [ADR-0016 — Evolution score](decisions/ADR-0016-evolution-score.md)
- [ADR-0017 — Alcohol counted in drinks with combined goals](decisions/ADR-0017-alcohol-goals.md)
- [ADR-0018 — Calendar](decisions/ADR-0018-calendar.md)
- [ADR-0019 — Alcohol-free timer and drink time](decisions/ADR-0019-alcohol-free-timer.md)
- [ADR-0020 — Calendars as views over automatic sources](decisions/ADR-0020-calendars-as-views.md)
- [ADR-0021 — Learning catalog and tracking](decisions/ADR-0021-learning-catalog-and-tracking.md)
- [ADR-0022 — Vocabulary from series and books](decisions/ADR-0022-vocabulary-from-series-and-books.md)
- [ADR-0023 — Learning and Social in the evolution score](decisions/ADR-0023-learning-and-social-score.md)
- [ADR-0024 — Outings replace the evening](decisions/ADR-0024-outings-replace-the-evening.md)
- [ADR-0025 — Gym workouts and the Health pillar](decisions/ADR-0025-gym-workouts-and-the-health-pillar.md)
- [ADR-0026 — One last drink time per day, and the 05:00 rule for timed items](decisions/ADR-0026-day-last-drink-and-early-starts.md)
- [ADR-0027 — Chart insight sentences](decisions/ADR-0027-chart-insight-sentences.md)
- [ADR-0028 — Milestones: experience, levels, traits and achievements](decisions/ADR-0028-milestones-experience-levels-traits-and-achievements.md)
- [ADR-0029 — Coins, missions and the chest](decisions/ADR-0029-coins-missions-and-the-chest.md)
- [ADR-0030 — Themes](decisions/ADR-0030-themes.md)
- [ADR-0031 — Files on the home network drive](decisions/ADR-0031-files-on-the-home-network-drive.md)
- [ADR-0032 — Production release and deployment](decisions/ADR-0032-production-release-and-deployment.md)
- [ADR-0033 — In-app updates and rollback](decisions/ADR-0033-in-app-updates-and-rollback.md)
- [ADR-0034 — Fresh start and tracking start date](decisions/ADR-0034-fresh-start-and-tracking-start-date.md)
- [ADR-0035 — Plans and home upkeep](decisions/ADR-0035-plans-and-home-upkeep.md)
- [ADR-0036 — Styles](decisions/ADR-0036-styles.md)
- [ADR-0037 — YouTube videos in Learning](decisions/ADR-0037-youtube-videos-in-learning.md)
- [ADR-0038 — Routines: fixed days or frequency, always in the calendar](decisions/ADR-0038-routines-fixed-days-or-frequency.md)
- [ADR-0039 — Atlas style and score levels](decisions/ADR-0039-atlas-style-and-score-levels.md)
- [ADR-0040 — Road data from Dawarich](decisions/ADR-0040-road-data-from-dawarich.md)
- [ADR-0041 — Map tiles served from the Raspberry Pi](decisions/ADR-0041-map-tiles-served-from-the-raspberry-pi.md)
- [ADR-0042 — Insights computed locally from LifeOS data](decisions/ADR-0042-insights-computed-locally-from-lifeos-data.md)
- [ADR-0043 — User-defined charts](decisions/ADR-0043-user-defined-charts.md)
- [ADR-0044 — French and English interface](decisions/ADR-0044-french-and-english-interface.md)
- [ADR-0045 — Styles that bring their own look](decisions/ADR-0045-styles-that-bring-their-own-look.md)
- [ADR-0046 — In Studio, the sidebar drills down into a page](decisions/ADR-0046-studio-sidebar-drills-down-into-a-page.md)
- [ADR-0047 — Direction B joins Studio](decisions/ADR-0047-direction-b-joins-studio.md)
- [ADR-0048 — Tabs on a Studio page](decisions/ADR-0048-tabs-on-a-studio-page.md)

## Operations

- [Raspberry Pi](operations/raspberry-pi.md): first install, the one-time upgrade to 0.2.0, every day, backups and restore, the command-line fallback.
- [Releases](operations/releases.md): branches, pull requests, the checks, `npm run release` and the tag.
- [GitHub setup](operations/github-setup.md): Actions, the protection of `main`, the packages and the read-only token of the Pi.
- [Production](operations/production.md): the images and stack files, fresh start, backups and the settings of the API.

## Design

- [Visual reference](design/visual-reference.md): the visual language of LifeOS, page by page.
- Design system: [ADR-0007](decisions/ADR-0007-design-system.md) for the tokens and rules, [Themes](design/themes.md) for what a theme holds and how to add one.
- [Character and badge artwork](design/character-assets.md): how to replace the generated drawings of the Milestones pages with drawn files.
- Approved targets: [Today layout](design/target/today-layout.png) and [entry panel](design/target/entry-panel.png).
- Explorations: [01 Today](design/explorations/01-today/), [02 Gym figures](design/explorations/02-gym-figures/), [03 Today, simplified](design/explorations/03-today-simplified/), [04 Character, pixel art](design/explorations/04-character-pixel/), [05 Character, vector](design/explorations/05-character-vector/), [06 Today, rethought](design/explorations/06-today-redesign/).
- [Images](images/): the screenshots and the architecture diagram of the front page, taken on the demo data.
- [The private folder](private-folder.md): what `docs/private/` holds and why it is never published.

## External services

- [Garmin Connect Personal API](garmin/personal-api.md): what Garmin documents and returns, for the Garmin import.
- [TVmaze and Open Library](learning/external-catalogs.md): the catalogs behind series and books.
- [Dictionary and translation services](learning/dictionary-services.md): the services behind the vocabulary.

## Work history

- [Specifications](specs/): every task exactly as it was received, by number.
- [Reports](reports/): the report of every task, with its screenshots.
- [Changelog](../CHANGELOG.md): the reports merged in each version.
- [First achievements catalog](achievements/catalog.json): the six achievements written before the milestones engine, kept as they were.

## Credits

- [Credits](credits.md): the third-party icons, font and recorded data, with their licences.

## Ideas

- [Ideas backlog](ideas.md): ideas kept for later; nothing there is a decision.
