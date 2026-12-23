# ADR-0049 — Sleep in tabs

## Status
Accepted. Amends ADR-0048.

## Context
ADR-0048 let a Studio page use tabs instead of the drilled-down sidebar and kept the drill-down for Sleep. After using Drinks in tabs, the project lead wants Sleep on the same model.

## Decision
Studio Sleep uses four tabs at the top of a panel: Last night, Duration, Stages and Schedule. The app sidebar stays the main menu on Sleep. Each tab's small chart is a miniature of a chart of its own panel, built from the same data. Charts made of columns show whole columns only, and a tab's words beside its value give way before its small chart.

## Consequences
Drinks and Sleep share one tab model, one grid and one hover. The drilled-down sidebar remains only in the Sidebar layout of Drinks, until that layout is removed.
