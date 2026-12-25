import { type CalendarDate, toDayNumber } from "../calendar/calendar-date.js";
import { type IsoWeek, isoWeekStart } from "../calendar/iso-week.js";
import type { EvolutionScore } from "../score/evolution-score.js";
import { wholePoints, wholeTotal } from "../score/whole-score.js";
import { SCORE_PILLAR_MAXIMUM } from "../score/score-rules.js";
import type { SocialWeek } from "./outing-weeks.js";

export const SCORE_WEEKS_READ = 14;

export interface DatedScore {
  readonly week: IsoWeek;
  readonly date: CalendarDate;
  readonly score: EvolutionScore;
}

export interface SocialScoreWeek {
  readonly week: IsoWeek;
  readonly date: CalendarDate;
  readonly points: number;
  readonly reachedGoal: boolean;
  readonly current: boolean;
}

export interface SocialScore {
  readonly points: number;
  readonly maximum: number;
  readonly change: number;
  readonly total: number;
  readonly totalMaximum: number;
  readonly share: number | null;
  readonly weeks: readonly SocialScoreWeek[];
}

export function socialPoints(score: EvolutionScore): number {
  return score.pillars
    .filter((pillar) => pillar.key === "social")
    .flatMap((pillar) => pillar.criteria)
    .reduce((total, criterion) => total + wholePoints(criterion.points), 0);
}

export function socialScore(
  current: EvolutionScore,
  earlier: EvolutionScore,
  history: readonly DatedScore[],
  weeks: readonly SocialWeek[],
  goal: number,
): SocialScore {
  const points = socialPoints(current);
  const total = wholeTotal(current);
  const countOf = new Map(
    weeks.map((week) => [toDayNumber(week.monday), week]),
  );
  return {
    points,
    maximum: SCORE_PILLAR_MAXIMUM.social,
    change: points - socialPoints(earlier),
    total,
    totalMaximum: current.maximum,
    share: total === 0 ? null : points / total,
    weeks: history.slice(-SCORE_WEEKS_READ).map(({ week, date, score }) => {
      const outings = countOf.get(toDayNumber(isoWeekStart(week)));
      return {
        week,
        date,
        points: socialPoints(score),
        reachedGoal: (outings?.count ?? 0) >= goal,
        current: outings?.current ?? false,
      };
    }),
  };
}
