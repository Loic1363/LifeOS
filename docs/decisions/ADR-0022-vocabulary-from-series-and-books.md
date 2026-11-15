# ADR-0022 — Vocabulary from series and books

## Status
Accepted.

## Context
The user learns English vocabulary from the series he watches and the books he reads. A word often has several meanings, and an automatic translation of the word alone is often wrong for the scene where it was heard. He wants to note a word quickly, without searching its meaning himself, and to keep the line and the context that gave it its meaning.

## Decision
A word is an English term or expression with one or more senses. A sense holds a part of speech, an English definition (optional for an own sense), a French translation, an optional example, its source (dictionary or own) and an optional own note. A sighting ties a sense to an episode, or to a book and page, on a log day, with the optional line heard and a context note. When a word is added, the dictionary senses are offered with their translations and the user chooses the one that fits; a word that already exists is either met again with an existing sense or given a new one. Only the API calls the dictionary and translation services; what is added is stored locally, pronunciation included, so the vocabulary works without network access. Every sense can be written by hand.

## Consequences
Vocabulary can be browsed by series, season, episode or book, and a word met in several works links them. Spaced-repetition review and the Learning score can build on senses and sightings. The quality of suggestions depends on the external services, which is why the chosen sense, the own note and manual entry exist.
