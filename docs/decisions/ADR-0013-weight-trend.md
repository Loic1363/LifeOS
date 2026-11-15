# ADR-0013 — Weight trend and projection

Status: Accepted

## Context
The weight corridor of ADR-0011 is a fixed plan. The project lead also wants a forecast that follows his real progress and reacts when his pace changes.

## Decision
The weight trend is a least-squares linear regression over the logged weights of the last 28 days, requiring at least 4 weights spanning at least 14 days. It gives the current pace, the projected date at which the target is reached and weekly projection points for at most 52 weeks. The plan position is ahead, on track or behind, with a tolerance of 14 days around the target date. The trend is computed in the API domain and drawn as a dashed line next to the corridor.

## Consequences
The forecast changes with every new weight and is only as reliable as the last four weeks. The corridor remains the plan; the projection shows where the current pace leads.
