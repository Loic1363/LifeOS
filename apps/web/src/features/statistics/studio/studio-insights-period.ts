import type { Wording } from "../../../style";
import {
  datesText,
  reachesStart,
  startText,
  type AnsweredPeriod,
} from "../insights-period";

export function studioPeriodText(
  answer: AnsweredPeriod,
  wording: Wording,
): string {
  const words = wording.messages.studioInsights.period;
  return reachesStart(answer)
    ? words.since(startText(answer, wording), answer.days)
    : words.between(datesText(answer, wording), answer.days);
}
