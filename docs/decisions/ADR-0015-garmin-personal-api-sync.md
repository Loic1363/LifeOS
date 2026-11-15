# ADR-0015 — Garmin data through the Personal API

Status: Accepted

## Context
ADR-0004 chose manual exports because no official personal access existed. Garmin now offers a Personal API: the account owner creates a key in Garmin Connect, exchanged for short-lived access tokens, giving read access to his own health and activity data. The exploration of Task 0010 confirmed sleep scores, daily summaries and activities for this account.

## Decision
LifeOS reads Garmin data through the Personal API, from its own server, with a key stored in the server's environment file and never in the repository. A sync runs on demand and every three hours, re-reads the last three days, and upserts records by their Garmin identifiers or calendar date, so it never duplicates. Daily summaries, sleep and activities are stored with their raw payloads. Garmin weight and body composition are ignored: weight stays a manual entry. The app warns before the key expires.

## Consequences
Garmin data arrives without manual exports. The key must be renewed before it expires, by the project lead. If the Personal API changes, only the infrastructure client and its mapping need updating; stored raw payloads allow new fields to be read later without re-importing.
