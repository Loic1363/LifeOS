# ADR-0045 — Styles that bring their own look

## Status
Accepted. Amends ADR-0036 and ADR-0039.

## Context
ADR-0036 made styles change layout only, and ADR-0039 made Atlas the default style. A visual exploration produced strong directions for a more premium, Mac-like LifeOS, and the project lead chose to keep two of them as styles: Studio and Matrix. One idea of a third direction, the sleep clock face, may join them later.

## Decision
A style may provide, page by page, its own layout, design tokens and chart components, on top of the shared themes. A page a style does not provide falls back to Atlas. The left sidebar and the top bar are shared by every style and never change with it. Today, Insights and Settings keep their Atlas look in the new styles until a later decision. Atlas remains the default. Classic and Source stay frozen. New styles are built one at a time, page by page, each page in English and French.

## Consequences
A new style can ship before it covers every page. Each page redesigned in a style is one more page to maintain, so styles grow only where they add real value. Tests and screenshots cover every style a page provides.
