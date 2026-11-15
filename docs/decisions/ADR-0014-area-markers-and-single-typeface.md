# ADR-0014 — Area markers and a single typeface

Status: Accepted

## Context
The project lead approved two target images for the Today page and the daily entry panel. They mark areas with small coloured squares instead of icons and use one typeface throughout. He found the monospace labels and the area icons less clean than this.

## Decision
Areas are marked by small solid rounded squares in their accent colour. Solar icons remain for navigation, controls and state illustrations. All text uses Onest, including section labels and chart labels; IBM Plex Mono is removed. Panels are built from cards with a coloured square, a title and a one-line summary.

## Consequences
The interface reads calmer and more uniform. Area recognition relies on colour and label together. Every screen and the style guide are updated.
