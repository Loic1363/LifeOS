# ADR-0029 — Coins, missions and the chest

## Status
Accepted.

## Context
The game layer of ADR-0028 rewards habits with experience and badges. The user also wants a currency he can later spend, earned both by long-term achievements and by short missions such as a number of push-ups in a day, and a visible moment of reward.

## Decision
Coins are kept in a ledger of entries that are never edited or deleted; the balance is their sum and a spend will be a negative entry. Each achievement tier gives coins once, by tier, including tiers unlocked from the history. Missions come from a catalogue file the user can edit; each day gets three daily missions and each week three weekly ones, drawn deterministically and varied across categories. Missions complete themselves from the data, give coins and a bonus when all of a period are done, and expire without penalty. Every gain is revealed once by a chest animation; gains from the history are summarised in one card. Spending, items and random loot are not part of this decision.

## Consequences
The user earns coins from his first day and can see why. A shop can later spend from the same ledger. Mission amounts and coins can be tuned in a file without code changes.
