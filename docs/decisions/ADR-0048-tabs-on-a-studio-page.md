# ADR-0048 — Tabs on a Studio page

## Status
Accepted, amended by ADR-0054

## Context
ADR-0046 made the Studio sidebar drill down into any page with sub-pages. For Drinks, the project lead preferred the layout of direction B: a few tabs at the top that already show their value and a small chart, joined to a large panel. He wants to compare both layouts in daily use before choosing.

## Decision
A Studio page may present its sections as tabs at the top of a panel instead of a drilled-down sidebar. Each tab shows its name, its current value and a small chart, and has its own address. On such a page the sidebar stays the main menu. A page never shows both at the same time. Drinks offers both layouts for now, chosen by a temporary setting; Sleep keeps the drilled-down sidebar.

## Consequences
Pages with few, comparable sections gain a summary at a glance in their tabs. Pages with many sections keep the drill-down. Keeping two layouts of Drinks doubles its maintenance until one is removed; the losing layout is removed in a later task.
