import type { SocialResponse, SocialScore } from "@lifeos/contracts";
import { toLocalDate } from "../../../../data";
import type { Wording } from "../../../../style";
import type { KeyFigureProps, RoundedBar } from "../../../../ui";
import { signedCount } from "./outings-view";

export const LEAST_SCORE_WEEKS = 10;
const PERCENT = 100;

export function scoreWeekBarsOf(
  score: SocialScore,
  { formats, messages }: Wording,
): readonly RoundedBar[] {
  const words = messages.studioSocialTabs.score;
  return score.weeks.map((week) => {
    const label = formats.formatWeekNumber(week.week);
    return {
      key: week.week,
      title: `${label} · ${formats.formatDayMonth(toLocalDate(week.date))}`,
      value: week.points,
      mark: week.reachedGoal ? "social-four" : "social-two",
      valueLabel: String(week.points),
      label,
      shortLabel: String(Number(week.week.slice(week.week.indexOf("W") + 1))),
      strong: week.current,
      valueText: words.points(week.points, week.reachedGoal, week.current),
      progress: week.current,
    };
  });
}

export function scoreChangeOf(
  score: SocialScore,
  { messages }: Wording,
): string {
  return messages.studioSocialTabs.score.change(signedCount(score.change));
}

export function scoreFiguresOf(
  social: SocialResponse,
  { formats, messages }: Wording,
): readonly KeyFigureProps[] {
  const words = messages.studioSocialTabs.score;
  const { score } = social;
  return [
    {
      label: words.weeksAtGoal,
      value: String(score.weeksAtGoal.atGoal),
      unit: words.weeksOf(score.weeksAtGoal.weeks),
    },
    score.share === null
      ? { label: words.share, value: "–", note: words.noShare }
      : {
          label: words.share,
          value: formats.formatShare(Math.round(score.share * PERCENT)),
          note: words.shareOf(score.total),
        },
  ];
}
