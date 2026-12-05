# ADR-0037 — YouTube videos in Learning

## Status
Accepted

## Context
The project lead watches many English videos on YouTube, often more than series, and Learning did not count them. Adding a video must take one pasted link. YouTube's public oEmbed endpoint gives a video's title, channel and thumbnail without a key, but not its duration; the YouTube Data API v3 gives the duration and needs an API key.

## Decision
Videos are a Learning source next to series and books. Each entry is one video watched in full on one day, with its YouTube id, title, channel, duration and thumbnail address. The API fetches metadata server side from the YouTube Data API v3 with a key read from the YOUTUBE_API_KEY setting, and falls back to oEmbed when the key is missing or the call fails, in which case the duration is entered by hand. Videos count in the Learning pillar by their duration, with the same weight per minute as series. Vocabulary words can be attached to a video as they are to an episode. A weekly English total adds series and video time against an editable goal, 5 hours by default.

## Consequences
LifeOS depends on one more outside service, used only when a video is added; without a key it keeps working with a manual duration. The key lives only in the server's environment. Thumbnails are loaded from YouTube's image host by the browser. Rewatches are separate entries and count again.
