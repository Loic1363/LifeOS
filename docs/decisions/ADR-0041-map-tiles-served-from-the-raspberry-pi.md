# ADR-0041 — Map tiles served from the Raspberry Pi

## Status
Accepted.

## Context
The Atlas "On the road" view (ADR-0040) draws the day's drives on a real map. A map background from an outside service would learn, from the tiles requested, where the project lead drives each day. LifeOS runs on a private network and should keep location data inside the home.

## Decision
The map background is a single Protomaps region file stored on the Raspberry Pi, outside the Docker images, mounted read-only on the API. The API serves its tiles to the web app; the browser never requests map data from an outside service. The map is drawn with MapLibre GL JS, styled from LifeOS design tokens in both themes, with the OpenStreetMap attribution visible. The region and the maximum zoom are chosen at installation and never written in the repository. The preview and the screenshots use a small fictional-area file far from the project lead's region; tests use synthetic files. Neither the API nor the proxy logs tile addresses.

## Consequences
LifeOS gains one runtime dependency, MapLibre GL JS, loaded only when a map is shown. The Pi stores one region file, refreshed by hand when a newer map is wanted. The map works offline. Areas outside the installed region have no background, and a missing file only removes the background, never the rest of the view.
