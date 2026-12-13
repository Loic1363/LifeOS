# ADR-0008 — Icon family

Status: Accepted. Area glyphs are superseded by ADR-0014.

## Context
ADR-0007 chose Phosphor. The primary visual reference uses solid two-tone glyphs for its areas, which Phosphor's single-tone fill icons do not reproduce, and the first implementation bundled the whole Phosphor library.

## Decision
Icons come from the Solar icon set by 480 Design, licensed under CC BY 4.0. Area glyphs use the BoldDuotone weight in the area accent; navigation and controls use the Linear weight in neutral colors; the brand mark uses the Bold weight. Only the icons actually used are bundled. The credit appears in [docs/credits.md](../credits.md).

## Consequences
One icon family across the product, visually close to the reference. The license requires keeping the credit. Replacing the family later only touches the ui icon components.
