# ADR-0004 — Garmin data through manual export

Status: Superseded by ADR-0015.

## Context
The official Garmin APIs are reserved for approved partners. Unofficial libraries sign in with personal credentials and can break without notice.

## Decision
Garmin data enters LifeOS only through files exported manually from Garmin Connect by the project lead and imported into the application. No Garmin credentials are stored and no automated connection to Garmin is made. The export format and the import flow will be decided in a later ADR, once real export files have been examined.

## Consequences
Garmin data is as recent as the last import. Importing the same file twice must not create duplicates. No Garmin credentials are ever stored.
