# ADR-0003 — Local hosting on a Raspberry Pi 5

Status: Accepted

## Context
LifeOS holds personal health data and is used at home. The project lead owns a Raspberry Pi 5.

## Decision
LifeOS runs on a Raspberry Pi 5 (ARM64, Linux) and is reachable only from the local network. It is never exposed to the internet and uses no cloud service. All data is stored on the device. Data entry happens from a desktop browser; layouts must remain usable on narrow screens, but entry from a phone is not a goal yet.

## Consequences
Every runtime dependency must run on ARM64 Linux with modest resources. Backups and access control are not covered by this decision and will be decided later.
