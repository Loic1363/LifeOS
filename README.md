<p align="center">
  <img src="docs/images/today-default-dark-1920.png" alt="LifeOS, the Today page" width="900">
</p>

<h1 align="center">LifeOS</h1>

<p align="center">Health, habits and learning in one self-hosted dashboard.</p>

<p align="center">
  <a href="https://github.com/Loic1363/LifeOS/actions/workflows/ci.yml"><img src="https://github.com/Loic1363/LifeOS/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="https://github.com/Loic1363/LifeOS/actions/workflows/release.yml"><img src="https://github.com/Loic1363/LifeOS/actions/workflows/release.yml/badge.svg" alt="Release"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-GPL--3.0-blue" alt="GPL-3.0"></a>
  <img src="https://img.shields.io/badge/self--hosted-Raspberry_Pi-A22846?logo=raspberrypi&logoColor=white" alt="Self-hosted on a Raspberry Pi">
</p>

LifeOS brings your daily log, Garmin data, workouts, reading, series, YouTube videos, routines and calendar into one place, and turns them into a single evolution score. It runs on one Raspberry Pi at home, and your data never leaves it.

> [!IMPORTANT]
> LifeOS is built for one home on a private network and has no user accounts. Never expose it to the internet: use a VPN to reach it from outside.

## Getting started

You need Docker Desktop and Node.js 26. On Windows, copy `.env.example` to `.env`, then double-click `local.cmd`: LifeOS opens on fictional demo data at http://localhost:5173. Every command and other platforms are covered in [the development guide](docs/development.md), and installing on a Raspberry Pi in [the Raspberry Pi guide](docs/operations/raspberry-pi.md).

## Documentation

Features, architecture, decisions and operations are all in [the documentation](docs/README.md).

## License

[GPL-3.0](LICENSE) © 2026 Loic1363 · [Credits](docs/credits.md)