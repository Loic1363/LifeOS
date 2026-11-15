# ADR-0025 — Gym workouts and the Health pillar

## Status
Accepted. Changes the Health criteria of ADR-0016 and adds a source to ADR-0020.

## Context
The user trains at home with dumbbells, push-ups and abs, in short routines, and may train at a gym later. He wants to log a workout quickly afterwards, or to be guided through a routine set by set with a rest timer, each exercise shown by an animated figure. Training should count in the evolution score.

## Decision
An exercise is built in or custom; it is measured in repetitions, repetitions per side or seconds, and is bodyweight or weighted. Built-in exercises have an animated figure in the "Print" style of design exploration 02; custom exercises show a neutral figure. A routine is an ordered list of exercises with planned sets, repetitions or durations and weights. A workout belongs to a log day, may follow a routine, and holds its sets. Workouts are logged after the fact or through a guided mode with a rest timer. A day with at least three sets counts as a gym session. Health stays at 400 points with five criteria of 80: sleep, alcohol, running, weight plan and gym; gym uses the weekly-capped rule of ADR-0023 with a default target of three sessions a week. The calendar gains an automatic "Workouts" source.

## Consequences
Home routines count in the score as soon as they are logged, and the figures make the Gym pages recognisable. Gym machines and barbells can be added later as custom or built-in exercises. The four earlier Health criteria weigh less, so the score history changes when it is recomputed.
