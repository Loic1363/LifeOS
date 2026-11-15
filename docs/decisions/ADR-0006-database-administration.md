# ADR-0006 — Database administration through Adminer

Status: Accepted

## Context
The project lead wants to browse tables and run SQL from a web page. phpMyAdmin only supports MySQL and MariaDB.

## Decision
Adminer runs as a separate container next to PostgreSQL. It is bound to the local machine in development and reachable only from the local network or the VPN on the Pi. It is a maintenance tool: the application never depends on it.

## Consequences
Direct edits in the database bypass application rules and are the project lead's responsibility. Adminer requires a password; credentials come from environment files that are never committed.
