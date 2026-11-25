# ADR-0033 — In-app updates and rollback

## Status
Accepted. Extends ADR-0032 (production release and deployment).

## Context
LifeOS runs on a Raspberry Pi from images published by the release workflow. Installing a version required commands on the Pi. The user wants new versions announced in the interface with their notes, installed or declined from there, and the ability to go back to an earlier version, without ever using the Pi's command line.

## Decision
A small updater service in the production stack is the only component allowed to control Docker. It accepts authenticated requests from the API only, performs only fixed actions on the LifeOS project (install a given version, roll back to a given version), and never acts on anything else on the Pi. Each release carries its own stack definition, which the updater installs before applying the version. Before every update the updater takes a backup linked to the versions involved; if the new version does not become healthy within a time limit, it rolls back automatically, restoring that backup when the database was migrated. The API reads the published releases and their notes with a read-only token limited to the repository, entered once in the interface. Updates, rollbacks and update settings require the Files password. Automatic updates are an option, off by default.

## Consequences
After this version, no update needs the Pi's command line. Access to Docker is concentrated in one small, restricted service, which is the most sensitive part of the stack and is reviewed as such. Every update can be undone, with a clear warning when going back loses data entered since. Installing this version itself is the last manual installation.
