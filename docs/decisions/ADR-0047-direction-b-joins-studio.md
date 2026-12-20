# ADR-0047 — Direction B joins Studio

## Status
Accepted. Amends ADR-0045.

## Context
ADR-0045 planned two new styles, Studio and Matrix. After using Studio, the project lead preferred to keep one new style and bring into it the charts he liked in the Matrix direction: day matrices like a contribution graph, and dot columns where one dot counts one unit.

## Decision
There is no Matrix style. Studio is the single new style. Day matrices and dot columns are Studio chart components, used where counting days or units reads better than bars. Atlas remains the default; Classic and Source stay frozen.

## Consequences
Each page is designed once, in Studio. Chart choices are made per sub-page; bars stay where a day holds several parts, as with the sleep stages.
