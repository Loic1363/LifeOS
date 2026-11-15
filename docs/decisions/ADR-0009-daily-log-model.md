# ADR-0009 — Daily log model

Status: Accepted

## Context
The core of LifeOS is a quick daily manual log: weight, drinks, evening out, mood, energy and a memo, with goals and streaks. Days are often filled late or corrected afterwards, and alcohol must be counted consistently over time.

## Decision
A day is identified by its calendar date in Europe/Brussels and every field is optional. Drinks are stored as servings with a type, a size and a quantity; volumes are stored in millilitres. Alcoholic servings store their own ABV, so changing a default never rewrites history. Alcohol is counted in Belgian standard units of 10 g of pure alcohol. An evening out belongs to the day it starts and may end on the next day. Mood and energy are separate scores from 1 to 5. Weeks are ISO weeks. A new entry defaults to the previous day before 05:00. Request and response shapes are defined once with zod in packages/contracts.

## Consequences
Any day can be filled or corrected at any time. Computed values (totals, units, streaks, weekly progress) are derived, never stored. The display rule for volumes (centilitres under one litre, litres above) belongs to the web app. Garmin data is modeled separately.
