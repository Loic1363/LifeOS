# ADR-0001 — English-only product and repository

Status: Accepted

## Context
LifeOS is a personal dashboard built and documented as a professional product, from written specifications and reports.

## Decision
The user interface, code, identifiers, documentation, specifications, ADRs and reports are written in English. Measurements use metric units: kilograms, kilometers, liters. Display formats for dates and times are decided with the design system.

## Consequences
One language to write and maintain. There is no localization layer; adding another language later requires extracting the interface strings.
