import type { LinkDelay, SeriesLink } from "./series-links.js";
import { SERIES_WORDING, type SeriesSide } from "./series-wording.js";

export const DELAY_TEXTS: Readonly<Record<LinkDelay, string>> = {
  sameDay: "the same day",
  followingDay: "the following day",
  nextDay: "the next day",
  nextNight: "the next night",
  oneDayLater: "one day later",
};

type WordedLink = Pick<SeriesLink, "first" | "second" | "direction">;

function opposite(side: SeriesSide): SeriesSide {
  return side === "high" ? "low" : "high";
}

function withCapital(text: string): string {
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
}

export function linkClause(
  { first, second, direction }: WordedLink,
  leading: SeriesSide = "high",
): string {
  const wording = SERIES_WORDING[first];
  const following = direction === "together" ? leading : opposite(leading);
  return `${wording[leading]} ${wording.plural ? "go" : "goes"} with ${SERIES_WORDING[second][following]}`;
}

export function linkText(link: WordedLink): string {
  return withCapital(linkClause(link));
}

export function linkSentence(
  link: WordedLink & Pick<SeriesLink, "delay">,
  periodDays: number,
  leading: SeriesSide = "high",
): string {
  return `Over the last ${String(periodDays)} days, ${linkClause(link, leading)} ${DELAY_TEXTS[link.delay]}.`;
}
