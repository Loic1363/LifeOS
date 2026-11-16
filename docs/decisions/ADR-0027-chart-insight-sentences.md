# ADR-0027 — Chart insight sentences

## Status
Accepted.

## Context
Area pages show charts without saying what is notable in them, so a record night or a bad week has to be spotted by eye. The pages fit one screen and must keep doing so.

## Decision
Each chart of an area page shows one short factual sentence in its header, computed in the API domain from the history of the chart's metric, up to one year back, even when the chart shows a shorter window, with one marker on the period it is about. The sentence is the most notable fact by priority: a record since at least seven days or nights (four weeks), then a streak of three periods on one side of the thirty-period average, then a record week, otherwise the comparison with the average. Each metric has a polarity: higher is better, lower is better, or toward the weight plan. Good and bad facts are stated in the same neutral tone; missing periods are skipped; fewer than seven values give no sentence. The sentence never adds height to the page.

## Consequences
The notable fact of every chart can be read without studying it. The same rules can later feed Today, notifications or achievements. Tuning a threshold changes every sentence at once, from one module.
