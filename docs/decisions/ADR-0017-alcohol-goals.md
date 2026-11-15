# ADR-0017 — Alcohol counted in drinks with combined goals

Status: Accepted

## Context
Standard alcohol units are precise but abstract for people, who think in drinks, and a remaining allowance reads as encouragement to drink. Several goals are wanted at once: a weekly maximum, alcohol-free days, and drinking less than the week before.

## Decision
The interface counts alcohol in drinks, one per alcoholic serving, with the beer volume as detail; standard units remain computed in the domain for energy and as a secondary detail. Goals hold a weekly drink limit and a weekly alcohol-free days target; drinking less than the same days of the previous week is an automatic indicator. Below the limit is shown neutrally and good news is stated explicitly. Energy from alcohol and from sugary drinks is reported separately. The evolution score's alcohol criterion combines alcohol-free days, weeks within the limit and weeks with fewer drinks.

## Consequences
The existing units limit is converted to drinks by the migration. Past scores change with the new criterion, as ADR-0016 allows.
