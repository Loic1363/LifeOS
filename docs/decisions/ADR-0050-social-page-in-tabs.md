# ADR-0050 — Social page in tabs

## Status
Accepted

## Context
The Social page only listed people seen and outings, with no reading over time. Drinks (ADR-0048) and Sleep (ADR-0049) moved to Studio tabs joined to a panel, and the same pattern makes pages consistent.

## Decision
In Studio, Social uses four tabs joined to one panel: Outings, People, Evenings and Score, with the shared tab strip, hover animation and three-column grid. Atlas keeps the previous page. All figures are computed in the domain layer from the existing outing, person, sleep, drinks and score data, scoped to the current user. People get a colour derived from their id from a palette of design tokens; no colour is stored. The comparison of sleep after an outing is a descriptive average with a minimum sample, never worded as a cause. Every Studio tab page builds its accent scale from its own area token, so a page matches its colour in the sidebar. Its other marks use shades of that scale or neutral greys; only a colour with its own meaning on that page, such as alcohol-free days on Drinks, keeps it.

## Consequences
Social reads like Drinks and Sleep and reuses their components. No new table is needed. Person colours can repeat when there are more than ten people. The sleep comparison depends on both sleep and outing data being logged.
