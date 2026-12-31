# ADR-0055 — Insights in the Studio style

## Status
Accepted

## Context
Insights crosses every area of LifeOS. In the Studio style each area page is drawn in tabs and coloured from its area token (ADR-0048, ADR-0050). Insights belongs to no area, and its seven tabs do not fit one Studio tab bar.

## Decision
In the Studio style, Insights is one page with five tabs: Overview, Drivers, Aftermath, Progress and My charts. Overview opens on a matrix of the links between series with the detail of one pair, and holds the former All series chart below it. Best days becomes a mode of Drivers. The page uses neutral tokens only; every series is drawn in the colour of its area. The current addresses keep working. The other styles are unchanged.

## Consequences
The links become the first thing Insights shows, and a series looks the same on Insights as on its area page. Two tabs disappear from the tab bar while their content stays reachable. The backend is unchanged by this decision; its redo is a later task.
