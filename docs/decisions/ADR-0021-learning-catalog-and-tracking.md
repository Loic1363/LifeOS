# ADR-0021 — Learning catalog and tracking

## Status
Accepted.

## Context
Learning is the second pillar of the evolution score and is not tracked yet. The user learns English mainly by watching series in English, often rewatching them, and reads books in French and English. He wants to find a series or a book by typing its name, and to log what he watched or read with as little effort as possible.

## Decision
Series come from the TVmaze public API and books from Open Library, both without a key. Only the API calls them; adding a series or a book stores it locally with its episodes and cover, so LifeOS keeps working without network access. Books can also be entered by hand.
A viewing is one episode on one log day, with its audio language and subtitles; every viewing is kept, rewatches included. Reading progress is the current page on a log day; pages read are derived. Series and books each have a status (want, in progress, finished, dropped). Learning becomes an area with its own colour. Time spent is not tracked.

## Consequences
The library works offline once filled, and a refresh brings new episodes on demand. The vocabulary module and the Learning score can build on viewings and reading progress. Catalog quality depends on the two services, especially for French books, which is why manual entry exists.
