# ADR-0011 — Charts and weight plan

Status: Accepted

## Context
LifeOS must show progress over time with the visual standard of its inspiration images. The project lead follows his weight inside a corridor between a fast and a slow trajectory, and wants energy from drinks expressed in body weight.

## Decision
Charts are React SVG components in the web ui layer, using d3-scale, d3-shape and d3-time for computation only, and styled exclusively through design tokens. No charting library is used. The weight plan is defined by a start date and weight and a target date and weight; the corridor is bounded by two normalized exponential curves with k = 1.5, computed in the API domain. The weight journey starts at the earliest logged weight. Drink energy uses default kilocalories per 100 ml per drink type and 7700 kcal per kilogram; it is derived, not stored.

## Consequences
Charts match the design system exactly and cost more to build than a library. Changing a default energy value changes past energy totals, until per-serving energy is stored with a usual drink. The corridor is a visual guide, not a medical recommendation.
