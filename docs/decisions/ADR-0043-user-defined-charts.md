# ADR-0043 — User-defined charts

## Status
Accepted.

## Context
Insights shows fixed views of the daily series. The project lead wants charts of his own, built once and shown every time, such as his sleep phases night by night or his weight since he started. Later, other people using LifeOS will want the same freedom.

## Decision
A user-defined chart is stored on the server with a title, a type (lines, area, bars or stacked bars), one to four series of the Insights catalogue, its own period and its position. The API refuses unknown series and combinations a type cannot draw meaningfully. Charts are drawn from the same series and rules as the rest of Insights; nothing is computed or stored beyond their definition. They live in the "My charts" tab of Insights, never in the sidebar.

## Consequences
LifeOS gains one table and a small API. Adding a series to the catalogue makes it available to custom charts at once. Some combinations stay impossible by design, so that every chart remains readable.
