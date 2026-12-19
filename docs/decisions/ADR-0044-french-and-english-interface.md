# ADR-0044 — French and English interface

## Status
Accepted. Amends ADR-0001 for the user interface only.

## Context
ADR-0001 made LifeOS English-only, with no localization layer. The project lead prefers to use LifeOS in French on some days and in English on others, and the project aims to serve other people later. Code, documentation and the project's written process stay in English.

## Decision
The user interface is available in English and French. The choice is a user setting stored on the server, so every device shows the same language. Interface texts live in typed message catalogues, one per language, with no new dependency; a missing translation fails the build. Dates, numbers, plurals and units follow the language through the platform's Intl APIs. Texts built by the API for the user are delivered in the chosen language. Product names, Garmin's own terms and a small glossary of deliberately English terms, such as "Level" and "Insights", stay in English in both languages. Text typed by the user is never translated. English remains the default.

## Consequences
Every new screen and every new sentence is written in both languages. Layouts must hold longer French labels. Adding a third language later means adding one catalogue and its formats.
