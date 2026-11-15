# ADR-0005 — Technology stack

Status: Accepted

## Context
LifeOS needs a fully custom interface, a typed and testable codebase built with mainstream professional tools, and must run on a Raspberry Pi 5. All-in-one dashboard tools impose their own look and are rejected.

## Decision
TypeScript everywhere, in strict mode. The browser application is a React single-page application built with Vite. The API runs on Node.js (Active LTS) with NestJS. The database is PostgreSQL, accessed through Prisma with versioned migrations. The repository is an npm workspaces monorepo with apps/web, apps/api and packages/contracts, where shared request and response types live. Tests use Vitest; linting and formatting use ESLint and Prettier; layer boundaries are enforced by lint rules. Services run in containers with Docker Compose.

## Consequences
One language across the product, with types shared between client and server. PostgreSQL requires a running database service, provided by Docker Compose on the development machine and on the Pi. Every package and container image must support ARM64. Garmin FIT files can be decoded with Garmin's official JavaScript SDK when the import is designed.
