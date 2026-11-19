# ADR-0030 — Themes

## Status
Accepted. Extends ADR-0007 (design tokens) and the artwork contract of ADR-0028.

## Context
The look of LifeOS is defined by design tokens and a single light theme. The user wants to change the whole visual aspect from a Settings page and to add personal themes later, possibly with their own illustrations, without reworking components.

## Decision
A theme is a complete named set of design tokens, with optional component variants and an optional artwork folder, registered in the style layer. Every component, chart and illustration reads the active theme; nothing visual is written outside it. Two themes exist: "Default", the current light look and the default, and "Default Dark". The choice is stored by the API for the installation and applied on first paint. Artwork is looked up in the theme's folder, then the shared folder, then the generator. There is no automatic switching.

## Consequences
A new theme is one file and, if wanted, one artwork folder. Contrast rules are checked per theme by tests. Every future visual change goes through tokens, so themes stay complete.
