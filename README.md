# LifeOS

[![CI](https://github.com/Loic1363/LifeOS/actions/workflows/ci.yml/badge.svg)](https://github.com/Loic1363/LifeOS/actions/workflows/ci.yml) [![Release](https://github.com/Loic1363/LifeOS/actions/workflows/release.yml/badge.svg)](https://github.com/Loic1363/LifeOS/actions/workflows/release.yml) [![License: GPL-3.0](https://img.shields.io/badge/license-GPL--3.0-blue?style=flat)](LICENSE) ![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat&logo=typescript&logoColor=white) ![React](https://img.shields.io/badge/React-087EA4?style=flat&logo=react&logoColor=white) ![NestJS](https://img.shields.io/badge/NestJS-E0234E?style=flat&logo=nestjs&logoColor=white) ![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=flat&logo=postgresql&logoColor=white) ![Docker](https://img.shields.io/badge/Docker-2496ED?style=flat&logo=docker&logoColor=white) ![Self-hosted · Raspberry Pi](https://img.shields.io/badge/Self--hosted_%C2%B7_Raspberry_Pi-A22846?style=flat&logo=raspberrypi&logoColor=white)

Track your health, habits and learning in one self-hosted dashboard.

![The Today page of LifeOS in the Default Dark theme](docs/images/today-dark-1920.png)

<details>
<summary>More screenshots</summary>

![Today in the Default theme](docs/images/today-light-1920.png)

![The videos of the Learning page](docs/images/learning-videos-1920.png)

![The month view of the calendar](docs/images/calendar-month-1920.png)

<img src="docs/images/today-phone-390.png" alt="Today on a phone" width="390">

</details>

## Made for one home

- LifeOS runs on one Raspberry Pi on your private network, for one home.
- Your data stays on your hardware: one PostgreSQL database on the Pi, backed up every day.
- There are no user accounts: anyone on the network can open it, and only Files has a password.
- Never expose it to the internet. To reach it from outside, connect to your home network through a VPN.

## Features

- **Health and body**: a daily log of weight, mood, energy and memos, a weight trend and plan, gym routines and guided workouts.
- **Sleep and activity**: sleep, steps, heart rate, stress, Body Battery and runs, synced from Garmin Connect.
- **Drinks**: water, coffee and alcohol per day, weekly alcohol goals and an alcohol-free timer.
- **Learning**: series from TVmaze, books from Open Library, YouTube videos, and the vocabulary met in them with its meanings and pronunciation.
- **Routines and calendar**: routines on fixed days or by frequency, events, Belgian public holidays, runs, outings and workouts in one calendar.
- **Evolution score**: one score out of 1000 across Health, Learning and Social, with the criteria behind every point.
- **Milestones**: experience, levels, a character, achievements, coins, missions and a reward chest.
- **Styles and themes**: the Classic and Source styles in light and dark themes, built from design tokens.

## Architecture

![The architecture of LifeOS](docs/images/architecture.svg)

A React web app and a NestJS API, each in layers and sharing typed contracts, run with PostgreSQL in a Docker stack whose updater installs and rolls back versions: see [docs/architecture.md](docs/architecture.md).

## Quick start

1. Requirements: Windows, Docker Desktop, Node.js 26, and a `.env` copied from `.env.example` with a database password of your own.
2. Double-click `local.cmd`: it starts the database, loads fictional demo data into its own database and starts the API and the web app.
3. Open http://localhost:5173 in your browser (`local.cmd` opens it for you).

The main development commands:

```sh
npm install
npm run db:up
npm run dev:api
npm run dev:web
npm run test
npm run build
```

Every command is described in [docs/development.md](docs/development.md). To install LifeOS on a Raspberry Pi, follow [the Raspberry Pi guide](docs/operations/raspberry-pi.md).

## Documentation

- [Documentation index](docs/README.md)
- [Architecture](docs/architecture.md)
- [Raspberry Pi operations](docs/operations/raspberry-pi.md)
- [Releases](docs/operations/releases.md)

## License and credits

[GPL-3.0](LICENSE). © 2026 Loic1363.

Third-party icons, font and recorded data are listed with their licences in [docs/credits.md](docs/credits.md).
