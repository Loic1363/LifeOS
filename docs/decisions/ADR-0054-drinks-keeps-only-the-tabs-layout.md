# ADR-0054 — Drinks keeps only the tabs layout

## Status
Accepted

## Context
ADR-0048 let Studio Drinks offer two layouts, tabs and a drilled-down sidebar, chosen by a temporary setting, and planned to remove the losing layout in a later task. Every Studio area page now uses tabs, and the tabs layout of Drinks is the one in use.

## Decision
Studio Drinks uses only the tabs layout. The sidebar layout, its setting, its stored column and the code used only by it are removed. A settings update that still sends the old field is accepted and the field ignored.

## Consequences
Drinks has one layout to maintain and Settings loses an option that only applied to Studio. Returning to a sidebar layout would mean rebuilding it. The settings table loses one column through a migration.
