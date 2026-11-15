import type {
  WeekComparison,
  WeekFigures,
  WeekProgressResponse,
} from "@lifeos/contracts";

const NO_FIGURES: WeekFigures = {
  drinks: 0,
  beerMl: 0,
  alcoholFreeDays: 0,
  alcoholUnits: 0,
  alcoholicKcal: 0,
  drinksKcal: 0,
  weightChangeKg: null,
  loggedDays: 0,
};

export function weekFigures(overrides: Partial<WeekFigures> = {}): WeekFigures {
  return { ...NO_FIGURES, ...overrides };
}

export function weekComparison(
  overrides: Partial<WeekComparison> = {},
): WeekComparison {
  return {
    from: "2026-11-09",
    to: "2026-11-15",
    days: 7,
    complete: true,
    current: NO_FIGURES,
    previous: {
      isoWeek: "2026-W45",
      from: "2026-11-02",
      to: "2026-11-08",
      ...NO_FIGURES,
    },
    changes: {
      drinks: 0,
      alcoholUnits: 0,
      alcoholUnitsFraction: null,
      alcoholicKcal: 0,
      drinksKcal: 0,
      weightChangeKg: null,
      loggedDays: 0,
    },
    ...overrides,
  };
}

export function weekProgress(
  overrides: Partial<WeekProgressResponse> = {},
): WeekProgressResponse {
  return {
    isoWeek: "2026-W46",
    from: "2026-11-09",
    to: "2026-11-15",
    loggedDays: 0,
    alcohol: {
      drinks: 0,
      limitDrinks: null,
      overLimit: null,
      beerMl: 0,
      unitsUsed: 0,
      alcoholFreeDays: 0,
      alcoholFreeDaysTarget: null,
      alcoholFreeWeeksInARow: 0,
    },
    weight: {
      startWeightKg: null,
      endWeightKg: null,
      changeKg: null,
      targetChangeKg: null,
      differenceKg: null,
    },
    drinksEnergy: {
      kcal: 0,
      bodyWeightKg: 0,
      alcoholicKcal: 0,
      alcoholicBodyWeightKg: 0,
      sugaryKcal: 0,
    },
    comparison: weekComparison(),
    ...overrides,
  };
}
