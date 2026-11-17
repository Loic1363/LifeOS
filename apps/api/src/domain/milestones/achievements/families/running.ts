import { hourOfLocalDateTime } from "../../../garmin/local-date-time.js";
import {
  type FamilyRule,
  NO_PARAMETERS,
  counted,
  measuredIn,
} from "../family-rule.js";
import { type DatedRun, monthKey, runsOf, weekKey } from "../history.js";
import {
  DAY_FILTER_RULES,
  dayFilterOf,
  numberOf,
  textOf,
} from "../parameters.js";
import {
  bestGroupTotal,
  countOf,
  runningBest,
  runningTotal,
} from "../series.js";

const METRES_PER_KILOMETRE = 1000;
const PERIODS = ["week", "month"] as const;
const MEASURES = ["km", "runs"] as const;

function kilometresOf({ run }: DatedRun): number {
  return (run.distanceM ?? 0) / METRES_PER_KILOMETRE;
}

export const runningDistance: FamilyRule = {
  parameters: NO_PARAMETERS,
  unit: () => measuredIn("km"),
  series: (history) =>
    runningTotal(
      runsOf(history).map((run) => ({
        date: run.date,
        amount: kilometresOf(run),
      })),
    ),
};

export const longestRun: FamilyRule = {
  parameters: NO_PARAMETERS,
  unit: () => measuredIn("km"),
  series: (history) =>
    runningBest(
      runsOf(history).map((run) => ({
        date: run.date,
        amount: kilometresOf(run),
      })),
    ),
};

export const runs: FamilyRule = {
  parameters: {
    ...DAY_FILTER_RULES,
    minKm: { kind: "number", minimum: 0 },
    beforeHour: { kind: "number", minimum: 1 },
  },
  unit: () => counted("run"),
  series: (history, parameters) => {
    const isOnDay = dayFilterOf(parameters);
    const minKm = numberOf(parameters, "minKm") ?? 0;
    const beforeHour = numberOf(parameters, "beforeHour");
    return countOf(
      runsOf(history)
        .filter(
          (run) =>
            isOnDay(run.date) &&
            kilometresOf(run) >= minKm &&
            (beforeHour === null ||
              hourOfLocalDateTime(run.run.startLocal) < beforeHour),
        )
        .map((run) => run.date),
    );
  },
};

export const runningBestPeriod: FamilyRule = {
  parameters: {
    period: { kind: "choice", options: PERIODS },
    measure: { kind: "choice", options: MEASURES },
  },
  unit: (parameters) =>
    textOf(parameters, "measure") === "runs"
      ? counted("run")
      : measuredIn("km"),
  series: (history, parameters) => {
    const keyOf = textOf(parameters, "period") === "month" ? monthKey : weekKey;
    const countsRuns = textOf(parameters, "measure") === "runs";
    return bestGroupTotal(
      runsOf(history).map((run) => ({
        date: run.date,
        group: keyOf(run.date),
        amount: countsRuns ? 1 : kilometresOf(run),
      })),
    );
  },
};

export const runningClimb: FamilyRule = {
  parameters: NO_PARAMETERS,
  unit: () => measuredIn("m", 0),
  series: (history) =>
    runningTotal(
      runsOf(history).map(({ date, run }) => ({
        date,
        amount: run.elevationGainM ?? 0,
      })),
    ),
};
