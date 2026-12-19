import type { Language } from "../language/language.js";
import type { LinkDelay, SeriesLink } from "./series-links.js";
import { type SeriesSide, statisticsWordsOf } from "./statistics-words.js";

type WordedLink = Pick<SeriesLink, "first" | "second" | "direction">;

function opposite(side: SeriesSide): SeriesSide {
  return side === "high" ? "low" : "high";
}

export function withCapital(text: string): string {
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
}

export function delayText(delay: LinkDelay, language: Language): string {
  return statisticsWordsOf(language).delays[delay];
}

export function linkClause(
  { first, second, direction }: WordedLink,
  language: Language,
  leading: SeriesSide = "high",
): string {
  const { series, goWith } = statisticsWordsOf(language);
  const wording = series[first];
  const following = direction === "together" ? leading : opposite(leading);
  return goWith(wording[leading], wording.plural, series[second][following]);
}

export function linkText(link: WordedLink, language: Language): string {
  return withCapital(linkClause(link, language));
}

export function linkSentence(
  link: WordedLink & Pick<SeriesLink, "delay">,
  periodText: string,
  language: Language,
  leading: SeriesSide = "high",
): string {
  return statisticsWordsOf(language).overPeriod(
    withCapital(periodText),
    linkClause(link, language, leading),
    delayText(link.delay, language),
  );
}
