# ADR-0032 — Production release and deployment

## Status
Accepted. Extends ADR-0003 (local hosting) and ADR-0005 (stack).

## Context
LifeOS is developed on a Windows PC and must run every day on a Raspberry Pi 5 that already serves other purposes and must not be reconfigured. The user wants a professional flow: tested changes, numbered versions, and a server that installs ready-made versions instead of building code.

## Decision
Work happens on branches merged into main through pull requests, where continuous integration runs the build, the checks and the tests. A version is a tag vX.Y.Z created by the user after `npm run release` has updated the version and the changelog. A release workflow builds multi-architecture container images and publishes them to the private GitHub Container Registry. The Pi runs a production compose stack (reverse proxy on port 80, API, PostgreSQL, backups) from those images, with all data under one folder on its SSD and the Files root mounted from the existing share. Migrations run once at start of a new version, after a backup. Backups are taken daily and kept 7 daily, 4 weekly and 12 monthly. The development PC works on test data once the real data has moved to the Pi.

## Consequences
The server never builds or needs development tools, and a version is exactly what passed the checks. The Pi's other uses are untouched. Backups make updates and rollbacks safe, which the in-app update of the next task relies on. The user keeps control of every git and GitHub action.
