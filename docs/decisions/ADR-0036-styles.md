# ADR-0036 — Styles

## Status
Accepted. Complements ADR-0030 (themes).

## Context
The user wants to try new arrangements of the interface without losing the current one, component by component, and to switch back at any time.

## Decision
A style is a named set of component overrides, chosen independently of the theme, stored with the settings on the server and applied before the first paint. Classic is the default style and the reference for every component. A style overrides only the components it redesigns; every other component uses its Classic version, so no page is duplicated. The first additional style, Source, overrides the top block of Today. Theme and style are chosen from the profile menu and from Settings → Appearance.

## Consequences
New layouts can be tried and shipped one component at a time while Classic stays intact. Every override must be kept working alongside its Classic version, so a style should only override what it truly changes; when an override becomes the preferred version, it can replace the Classic one in a later decision.
