# ADR-0007 — Design system

Status: Accepted. The icon family is superseded by ADR-0008; the text typeface is superseded by ADR-0012.

## Context
Beauty is the first priority of LifeOS. The visual identity is set by docs/design/visual-reference.md, whose primary reference is a light interface with colored areas, hairlines and tinted cards. Every screen must be built from shared, named decisions rather than local styling.

## Decision
Design tokens are defined once in TypeScript in the web style layer and exposed to CSS as custom properties by a theme; components use CSS Modules that reference only these properties. The light theme is the only theme for now; the structure allows a dark theme to be added as a second theme object. Text uses Plus Jakarta Sans; small section labels use IBM Plex Mono; both are self-hosted. Icons come from Phosphor: solid glyphs in area accents, line icons for navigation. Six areas (body, sleep, activity, heart, drinks, social) each have an accent, an edge and a tint color. Spacing follows a 4 px grid, radii are small, cards use hairlines instead of shadows, and text colors meet WCAG AA contrast. Times use the 24-hour format and dates the day-month order. A style guide page shows every token and component.

## Consequences
The look of the product changes only through the style layer. New components must be added to the style guide. Area colors are reserved for area data and never used as decoration. Fonts and icons work without internet access.
