# ADR-0039 — Atlas style and score levels

## Status
Accepted. Extends ADR-0036.

## Context
The project lead wants a new arrangement of Today, built on a target design kept privately, with a two-column page, a radar of the three pillars and a level that is easy to read. Classic and Source are complete; maintaining every new feature in three styles costs too much.

## Decision
A third style, Atlas, is added. It changes the arrangement of the interface only; fonts, colors, tokens and themes are shared. Atlas becomes the default style once its Today page is complete, and the other styles stay selectable. From then on, new features are built for Atlas only; Classic and Source are frozen and keep working. In Atlas, the level shown with the evolution score is the score's hundreds: floor(score / 100), from 0 to 10. The level of the character in Milestones is a separate notion and is named "Character level" wherever both could be confused.

## Consequences
Today in Atlas is a main column and a right rail. Features that exist only in Atlas are absent from Classic and Source by design. Two levels exist in the product with distinct names.
