# LifeOS

[![CI](https://github.com/Loic1363/LifeOS/actions/workflows/ci.yml/badge.svg)](https://github.com/Loic1363/LifeOS/actions/workflows/ci.yml) [![Release](https://github.com/Loic1363/LifeOS/actions/workflows/release.yml/badge.svg)](https://github.com/Loic1363/LifeOS/actions/workflows/release.yml) [![License: GPL-3.0](https://img.shields.io/badge/license-GPL--3.0-blue?style=flat)](LICENSE) ![Docker](https://img.shields.io/badge/Docker-2496ED?style=flat&logo=docker&logoColor=white) ![Self-hosted · Raspberry Pi](https://img.shields.io/badge/Self--hosted_%C2%B7_Raspberry_Pi-A22846?style=flat&logo=raspberrypi&logoColor=white)

LifeOS brings your daily log, Garmin data, workouts, reading, series, YouTube videos, routines and calendar into one place, and turns them into a single evolution score. It runs on one Raspberry Pi at home, and your data never leaves it.

> [!IMPORTANT]
> LifeOS is built for one home on a private network and has no user accounts. Never expose it to the internet: use a VPN to reach it from outside.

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
- [Features](docs/features.md)
- [Architecture](docs/architecture.md)
- [Decisions](docs/decisions/)
- [Development](docs/development.md)
- [Raspberry Pi guide](docs/operations/raspberry-pi.md)
- [Releases](docs/operations/releases.md)
- [Specifications and reports](docs/specs/)
- [Ideas](docs/ideas.md)

## License

[GPL-3.0](LICENSE) © 2026 Loic1363 · [Credits](docs/credits.md)
