# ADR-0002 — Repository workflow and conventions

Status: Accepted

## Context
LifeOS is built one task at a time from written specifications. The repository must read as the work of a conventional engineering team and be easy to resume after an interruption.

## Decision
The project lead owns every Git and GitHub operation; implementation work never runs Git commands and never creates Git hooks. Each task has a number: its specification is stored in docs/specs/NNNN-kebab-title.md and its report in docs/reports/NNNN-kebab-title.md. Decisions are ADRs in docs/decisions/ADR-NNNN-kebab-title.md, containing only Status, Context, Decision and Consequences; they are dictated in specifications and recorded verbatim. Code and hand-written configuration contain no comments. All visual styling lives in a style layer of design tokens. Ideas not retained go to docs/ideas.md.

## Consequences
Every change can be traced from its specification to its report. No decision is made silently. Work can resume from docs/architecture.md, the last specification and the last report.
