# ADR-0040 — Road data from Dawarich

## Status
Accepted.

## Context
The project lead drives a lot and records his trips with Dawarich, a self-hosted location history running on the same Raspberry Pi as LifeOS. He wants to see his time on the road, distances, cities and stops at named places in LifeOS, next to the rest of his day, without managing anything twice.

## Decision
LifeOS reads road data from Dawarich through its API and never writes to it. The address and the key are server settings (DAWARICH_URL, DAWARICH_API_KEY) read by the API only. LifeOS stores no location data: it reads on demand and keeps a short-lived cache in memory. Distances, time on the road, the day's track, stops at named places, cities and the week, month and year totals are computed by the API from Dawarich's answers, preferring Dawarich's own figures where it provides them. Without the settings, or when Dawarich does not answer, LifeOS shows that state and nothing else breaks. The preview, the tests and every screenshot use a fictional source far from the project lead's region.

## Consequences
LifeOS depends on one more service, on the same machine, only to show road data. Location data never enters the LifeOS database, its backups or its repository. The road view is shown in the Atlas style only (ADR-0039).
