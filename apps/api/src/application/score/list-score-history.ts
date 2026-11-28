import {
  type CalendarDate,
  compareCalendarDates,
} from "../../domain/calendar/calendar-date.js";
import type { IsoWeek } from "../../domain/calendar/iso-week.js";
import {
  type EvolutionScore,
  evolutionScore,
} from "../../domain/score/evolution-score.js";
import {
  scoreWeekCount,
  scoreWeekDates,
} from "../../domain/score/score-history.js";
import { SCORE_HISTORY_MAX_WEEKS } from "../../domain/score/score-rules.js";
import {
  isCounted,
  scoreSourcesCountedFrom,
} from "../../domain/fresh-start/counted-history.js";
import type { Clock } from "../clock.js";
import { requirePastOrPresentDate } from "../day-log/day-date.js";
import {
  NEVER_RESET,
  type TrackingStartReader,
  countedFrom,
} from "../fresh-start/tracking-start-reader.js";
import { invalidInput } from "../invalid-input-error.js";
import { type ScoreRepositories, loadScoreSources } from "./score-sources.js";

export interface WeekScore {
  readonly week: IsoWeek;
  readonly date: CalendarDate;
  readonly score: EvolutionScore;
}

const TO_PATH = ["to"];

export class ListScoreHistory {
  constructor(
    private readonly repositories: ScoreRepositories,
    private readonly clock: Clock,
    private readonly trackingStart: TrackingStartReader = NEVER_RESET,
  ) {}

  async execute(
    fromText: string,
    toText: string,
  ): Promise<readonly WeekScore[]> {
    const from = requirePastOrPresentDate(fromText, this.clock, ["from"]);
    const to = requirePastOrPresentDate(toText, this.clock, TO_PATH);
    if (compareCalendarDates(from, to) > 0) {
      throw invalidInput(TO_PATH, "must not be before from");
    }
    if (scoreWeekCount(from, to) > SCORE_HISTORY_MAX_WEEKS) {
      throw invalidInput(
        TO_PATH,
        `the range must cover at most ${String(SCORE_HISTORY_MAX_WEEKS)} weeks`,
      );
    }
    const start = await countedFrom(this.trackingStart);
    const weeks = scoreWeekDates(from, to).filter(
      (week) => start === null || isCounted(week.date, start),
    );
    const earliest = weeks[0]?.date ?? from;
    const sources = scoreSourcesCountedFrom(
      await loadScoreSources(this.repositories, earliest, to),
      start,
    );
    return weeks.map(({ week, date }) => ({
      week,
      date,
      score: evolutionScore(sources, date),
    }));
  }
}
