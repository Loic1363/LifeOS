import {
  ABV_PERCENT_MAX as CONTRACT_ABV_PERCENT_MAX,
  ALCOHOLIC_DRINK_TYPES as CONTRACT_ALCOHOLIC_DRINK_TYPES,
  ALCOHOL_FREE_STRETCH_STATES as CONTRACT_ALCOHOL_FREE_STRETCH_STATES,
  LOG_DAY_START_HOUR,
  ABV_PERCENT_MIN as CONTRACT_ABV_PERCENT_MIN,
  BEST_SLEEP_NIGHTS as CONTRACT_BEST_SLEEP_NIGHTS,
  BEER_SIZES_ML,
  COFFEE_KCAL_PER_CUP,
  CORRIDOR_POSITIONS as CONTRACT_CORRIDOR_POSITIONS,
  DAY_RANGE_MAX_DAYS as CONTRACT_DAY_RANGE_MAX_DAYS,
  DAYS_PER_WEEK as CONTRACT_DAYS_PER_WEEK,
  DEFAULT_ABV_PERCENT,
  DEFAULT_KCAL_PER_100_ML,
  DEFAULT_SIZE_ML,
  DRINK_TYPES as CONTRACT_DRINK_TYPES,
  KCAL_PER_KG_BODY_WEIGHT as CONTRACT_KCAL_PER_KG_BODY_WEIGHT,
  MEMO_MAX_LENGTH as CONTRACT_MEMO_MAX_LENGTH,
  OUTINGS_PER_DAY_MAX as CONTRACT_OUTINGS_PER_DAY_MAX,
  OUTING_DESCRIPTION_MAX_LENGTH as CONTRACT_OUTING_DESCRIPTION_MAX_LENGTH,
  OUTING_DESCRIPTION_MIN_LENGTH as CONTRACT_OUTING_DESCRIPTION_MIN_LENGTH,
  OUTING_PEOPLE_MAX as CONTRACT_OUTING_PEOPLE_MAX,
  PEOPLE_SEEN_WINDOW_DAYS as CONTRACT_PEOPLE_SEEN_WINDOW_DAYS,
  PERSON_NAME_MAX_LENGTH as CONTRACT_PERSON_NAME_MAX_LENGTH,
  PERSON_NAME_MIN_LENGTH as CONTRACT_PERSON_NAME_MIN_LENGTH,
  PLAN_HEADLINES as CONTRACT_PLAN_HEADLINES,
  PLAN_HEADLINE_TONES as CONTRACT_PLAN_HEADLINE_TONES,
  PLAN_POSITIONS as CONTRACT_PLAN_POSITIONS,
  PLAN_POSITION_TOLERANCE_DAYS as CONTRACT_PLAN_POSITION_TOLERANCE_DAYS,
  PROJECTION_MAX_WEEKS as CONTRACT_PROJECTION_MAX_WEEKS,
  SCORE_ALCOHOL_FEWER_WEEKS_POINTS,
  SCORE_ALCOHOL_FREE_DAYS_POINTS,
  SCORE_ALCOHOL_LIMIT_WEEKS_POINTS,
  SCORE_CHANGE_DAYS as CONTRACT_SCORE_CHANGE_DAYS,
  SCORE_CRITERIA as CONTRACT_SCORE_CRITERIA,
  SCORE_CRITERION_MAXIMUM as CONTRACT_SCORE_CRITERION_MAXIMUM,
  SCORE_HISTORY_MAX_WEEKS as CONTRACT_SCORE_HISTORY_MAX_WEEKS,
  SCORE_MAX as CONTRACT_SCORE_MAX,
  SCORE_MAXIMUM as CONTRACT_SCORE_MAXIMUM,
  SCORE_MIN as CONTRACT_SCORE_MIN,
  SCORE_PILLARS as CONTRACT_SCORE_PILLARS,
  SCORE_PILLAR_CRITERIA as CONTRACT_SCORE_PILLAR_CRITERIA,
  SCORE_PILLAR_MAXIMUM as CONTRACT_SCORE_PILLAR_MAXIMUM,
  SCORE_PILLAR_STATES as CONTRACT_SCORE_PILLAR_STATES,
  SCORE_RUNNING_KM_WITHOUT_GOAL,
  SCORE_SLEEP_SCORE_FULL,
  SCORE_WEIGHT_HEADLINE_POINTS,
  SCORE_WINDOW_DAYS as CONTRACT_SCORE_WINDOW_DAYS,
  SERVING_QUANTITY_MAX as CONTRACT_SERVING_QUANTITY_MAX,
  SERVING_QUANTITY_MIN as CONTRACT_SERVING_QUANTITY_MIN,
  SERVINGS_PER_DAY_MAX as CONTRACT_SERVINGS_PER_DAY_MAX,
  SODA_SIZES_ML,
  SPIRITS_SIZES_ML,
  TARGET_WEIGHT_KG_MAX as CONTRACT_TARGET_WEIGHT_KG_MAX,
  TARGET_WEIGHT_KG_MIN as CONTRACT_TARGET_WEIGHT_KG_MIN,
  TREND_MIN_SPAN_DAYS as CONTRACT_TREND_MIN_SPAN_DAYS,
  TREND_MIN_WEIGHTS as CONTRACT_TREND_MIN_WEIGHTS,
  TREND_WINDOW_DAYS as CONTRACT_TREND_WINDOW_DAYS,
  WATER_SIZES_ML,
  WEEKLY_ALCOHOL_FREE_DAYS_DEFAULT as CONTRACT_WEEKLY_ALCOHOL_FREE_DAYS_DEFAULT,
  WEEKLY_ALCOHOL_FREE_DAYS_MAX as CONTRACT_WEEKLY_ALCOHOL_FREE_DAYS_MAX,
  WEEKLY_ALCOHOL_FREE_DAYS_MIN as CONTRACT_WEEKLY_ALCOHOL_FREE_DAYS_MIN,
  WEEKLY_DRINK_LIMIT_DEFAULT as CONTRACT_WEEKLY_DRINK_LIMIT_DEFAULT,
  WEEKLY_DRINK_LIMIT_MAX as CONTRACT_WEEKLY_DRINK_LIMIT_MAX,
  WEEKLY_DRINK_LIMIT_MIN as CONTRACT_WEEKLY_DRINK_LIMIT_MIN,
  WEEKLY_ENGLISH_EPISODES_DEFAULT as CONTRACT_WEEKLY_ENGLISH_EPISODES_DEFAULT,
  WEEKLY_ENGLISH_EPISODES_MAX as CONTRACT_WEEKLY_ENGLISH_EPISODES_MAX,
  WEEKLY_ENGLISH_EPISODES_MIN as CONTRACT_WEEKLY_ENGLISH_EPISODES_MIN,
  WEEKLY_NEW_SENSES_DEFAULT as CONTRACT_WEEKLY_NEW_SENSES_DEFAULT,
  WEEKLY_NEW_SENSES_MAX as CONTRACT_WEEKLY_NEW_SENSES_MAX,
  WEEKLY_NEW_SENSES_MIN as CONTRACT_WEEKLY_NEW_SENSES_MIN,
  WEEKLY_OUTINGS_DEFAULT as CONTRACT_WEEKLY_OUTINGS_DEFAULT,
  WEEKLY_OUTINGS_MAX as CONTRACT_WEEKLY_OUTINGS_MAX,
  WEEKLY_OUTINGS_MIN as CONTRACT_WEEKLY_OUTINGS_MIN,
  WEEKLY_PAGES_READ_DEFAULT as CONTRACT_WEEKLY_PAGES_READ_DEFAULT,
  WEEKLY_PAGES_READ_MAX as CONTRACT_WEEKLY_PAGES_READ_MAX,
  WEEKLY_PAGES_READ_MIN as CONTRACT_WEEKLY_PAGES_READ_MIN,
  WEEKLY_RUNNING_KM_MAX as CONTRACT_WEEKLY_RUNNING_KM_MAX,
  WEEKLY_RUNNING_KM_MIN as CONTRACT_WEEKLY_RUNNING_KM_MIN,
  WEEKLY_RUNNING_KM_STEP,
  WEEKLY_TARGET_KEYS as CONTRACT_WEEKLY_TARGET_KEYS,
  WEEKLY_WEIGHT_CHANGE_KG_MAX as CONTRACT_WEEKLY_WEIGHT_CHANGE_KG_MAX,
  WEEKLY_WEIGHT_CHANGE_KG_MIN as CONTRACT_WEEKLY_WEIGHT_CHANGE_KG_MIN,
  WEEK_RANGE_MAX_WEEKS as CONTRACT_WEEK_RANGE_MAX_WEEKS,
  WEIGHT_KG_MAX as CONTRACT_WEIGHT_KG_MAX,
  WEIGHT_KG_MIN as CONTRACT_WEIGHT_KG_MIN,
  WEIGHT_KG_STEP,
  WEIGHT_RANGE_MAX_DAYS as CONTRACT_WEIGHT_RANGE_MAX_DAYS,
  WEIGHT_THRESHOLD_FIRST_KG,
  WEIGHT_THRESHOLD_LAST_WITHOUT_TARGET_KG,
  WEIGHT_THRESHOLD_STEP_KG,
  WINE_SIZES_ML,
  dayTotalsSchema,
  drinkServingSchema,
  drinkTimesSchema,
} from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import { WEEKLY_TARGET_KEYS } from "../domain/goals/weekly-targets.js";
import { DAY_RANGE_MAX_DAYS } from "../application/day-log/day-date.js";
import { WEEK_RANGE_MAX_WEEKS } from "../application/goals/list-week-progress.js";
import { WEIGHT_RANGE_MAX_DAYS } from "../application/weight/list-weights.js";
import { DAYS_PER_WEEK } from "../domain/calendar/iso-week.js";
import { MINUTES_PER_HOUR } from "../domain/calendar/time-of-day.js";
import { ALCOHOL_FREE_STRETCH_STATES } from "../domain/day/alcohol-free-stretch.js";
import {
  MEMO_MAX_LENGTH,
  SCORE_MAX,
  SCORE_MIN,
  WEIGHT_KG_DECIMALS,
  WEIGHT_KG_MAX,
  WEIGHT_KG_MIN,
} from "../domain/day/day-fields.js";
import { dayTotals } from "../domain/day/day-totals.js";
import {
  ALCOHOLIC_DRINK_TYPES,
  DRINK_CATALOG,
  DRINK_TYPES,
} from "../domain/day/drink-catalog.js";
import { KCAL_PER_KG_BODY_WEIGHT } from "../domain/day/drink-energy.js";
import {
  ABV_PERCENT_DECIMALS,
  ABV_PERCENT_MAX,
  ABV_PERCENT_MIN,
  SERVING_QUANTITY_MAX,
  SERVING_QUANTITY_MIN,
  SERVINGS_PER_DAY_MAX,
  createDrinkServing,
} from "../domain/day/drink-serving.js";
import {
  LOG_DAY_START_MINUTE,
  NO_DRINK_TIMES,
} from "../domain/day/drink-times.js";
import {
  OUTINGS_PER_DAY_MAX,
  OUTING_DESCRIPTION_MAX_LENGTH,
  OUTING_DESCRIPTION_MIN_LENGTH,
  OUTING_PEOPLE_MAX,
} from "../domain/day/outing.js";
import { PEOPLE_SEEN_WINDOW_DAYS } from "../domain/people/people-seen.js";
import {
  PERSON_NAME_MAX_LENGTH,
  PERSON_NAME_MIN_LENGTH,
} from "../domain/people/person-name.js";
import {
  TARGET_WEIGHT_KG_MAX,
  TARGET_WEIGHT_KG_MIN,
  WEEKLY_ALCOHOL_FREE_DAYS_DEFAULT,
  WEEKLY_ALCOHOL_FREE_DAYS_MAX,
  WEEKLY_ALCOHOL_FREE_DAYS_MIN,
  WEEKLY_DRINK_LIMIT_DEFAULT,
  WEEKLY_DRINK_LIMIT_MAX,
  WEEKLY_DRINK_LIMIT_MIN,
  WEEKLY_ENGLISH_EPISODES_DEFAULT,
  WEEKLY_ENGLISH_EPISODES_MAX,
  WEEKLY_ENGLISH_EPISODES_MIN,
  WEEKLY_NEW_SENSES_DEFAULT,
  WEEKLY_NEW_SENSES_MAX,
  WEEKLY_NEW_SENSES_MIN,
  WEEKLY_OUTINGS_DEFAULT,
  WEEKLY_OUTINGS_MAX,
  WEEKLY_OUTINGS_MIN,
  WEEKLY_PAGES_READ_DEFAULT,
  WEEKLY_PAGES_READ_MAX,
  WEEKLY_PAGES_READ_MIN,
  WEEKLY_RUNNING_KM_DECIMALS,
  WEEKLY_RUNNING_KM_MAX,
  WEEKLY_RUNNING_KM_MIN,
  WEEKLY_WEIGHT_CHANGE_KG_MAX,
  WEEKLY_WEIGHT_CHANGE_KG_MIN,
} from "../domain/goals/goals.js";
import { BEST_SLEEP_NIGHTS } from "../domain/records/records.js";
import {
  ALCOHOL_FEWER_WEEKS_POINTS,
  ALCOHOL_FREE_DAYS_POINTS,
  ALCOHOL_LIMIT_WEEKS_POINTS,
  RUNNING_KM_WITHOUT_GOAL,
  SCORE_CHANGE_DAYS,
  SCORE_CRITERIA,
  SCORE_CRITERION_MAXIMUM,
  SCORE_HISTORY_MAX_WEEKS,
  SCORE_MAXIMUM,
  SCORE_PILLARS,
  SCORE_PILLAR_CRITERIA,
  SCORE_PILLAR_MAXIMUM,
  SCORE_PILLAR_STATES,
  SCORE_WINDOW_DAYS,
  SLEEP_SCORE_FULL,
  WEIGHT_HEADLINE_POINTS,
} from "../domain/score/score-rules.js";
import {
  FIRST_THRESHOLD_KG,
  LAST_THRESHOLD_WITHOUT_TARGET_KG,
  THRESHOLD_STEP_KG,
} from "../domain/weight/next-threshold.js";
import {
  PLAN_HEADLINES,
  PLAN_HEADLINE_TONES,
} from "../domain/weight/plan-headline.js";
import {
  PLAN_POSITIONS,
  PLAN_POSITION_TOLERANCE_DAYS,
} from "../domain/weight/plan-position.js";
import { CORRIDOR_POSITIONS } from "../domain/weight/plan-status.js";
import {
  PROJECTION_MAX_WEEKS,
  TREND_MIN_SPAN_DAYS,
  TREND_MIN_WEIGHTS,
  TREND_WINDOW_DAYS,
} from "../domain/weight/trend.js";

const CONTRACT_SIZES_ML = {
  water: WATER_SIZES_ML,
  soda: SODA_SIZES_ML,
  beer: BEER_SIZES_ML,
  wine: WINE_SIZES_ML,
  spirits: SPIRITS_SIZES_ML,
} as const;

describe("the weekly targets of the contracts and of the domain", () => {
  it("are the same list in the same order", () => {
    expect(CONTRACT_WEEKLY_TARGET_KEYS).toEqual(WEEKLY_TARGET_KEYS);
  });
});

describe("the drink types of the contracts and of the domain", () => {
  it("are the same list in the same order", () => {
    expect(CONTRACT_DRINK_TYPES).toEqual(DRINK_TYPES);
  });
});

describe("the drink catalog of the contracts and of the domain", () => {
  it.each(["water", "soda", "beer", "wine", "spirits"] as const)(
    "allow the same sizes for %s",
    (type) => {
      expect(CONTRACT_SIZES_ML[type]).toEqual(DRINK_CATALOG[type].sizesMl);
    },
  );

  it.each(["water", "soda", "beer", "wine", "spirits"] as const)(
    "default to the same size for %s",
    (type) => {
      expect(DEFAULT_SIZE_ML[type]).toBe(DRINK_CATALOG[type].defaultSizeMl);
    },
  );

  it.each(["beer", "wine", "spirits"] as const)(
    "default to the same ABV for %s",
    (type) => {
      expect(DEFAULT_ABV_PERCENT[type]).toBe(
        DRINK_CATALOG[type].defaultAbvPercent,
      );
    },
  );

  it.each(["water", "soda", "beer", "wine", "spirits"] as const)(
    "default to the same energy per 100 ml for %s",
    (type) => {
      expect(DEFAULT_KCAL_PER_100_ML[type]).toBe(
        DRINK_CATALOG[type].kcalPer100Ml,
      );
      expect(DRINK_CATALOG[type].kcalPerCup).toBeNull();
    },
  );

  it("agree on the energy of a cup of coffee and of a kilogram of body weight", () => {
    expect(COFFEE_KCAL_PER_CUP).toBe(DRINK_CATALOG.coffee.kcalPerCup);
    expect(DRINK_CATALOG.coffee.kcalPer100Ml).toBeNull();
    expect(CONTRACT_KCAL_PER_KG_BODY_WEIGHT).toBe(KCAL_PER_KG_BODY_WEIGHT);
  });

  it("agree that coffee has no size and no ABV", () => {
    expect(DRINK_CATALOG.coffee.measure).toBe("cups");
    expect(drinkServingSchema.parse({ type: "coffee", quantity: 1 })).toEqual({
      type: "coffee",
      sizeMl: null,
      quantity: 1,
      abvPercent: null,
    });
  });

  it("produce the same serving from the same request", () => {
    for (const type of DRINK_TYPES) {
      const parsed = drinkServingSchema.parse({ type, quantity: 2 });
      const created = createDrinkServing({
        type,
        sizeMl: null,
        quantity: 2,
        abvPercent: null,
      });

      expect(created).toEqual({ ok: true, value: parsed });
    }
  });
});

describe("the drink times of the contracts and of the domain", () => {
  it("cover the same alcoholic types in the same order", () => {
    expect(CONTRACT_ALCOHOLIC_DRINK_TYPES).toEqual(ALCOHOLIC_DRINK_TYPES);
    expect(Object.keys(drinkTimesSchema.shape)).toEqual(ALCOHOLIC_DRINK_TYPES);
    expect(drinkTimesSchema.parse({})).toEqual(NO_DRINK_TIMES);
  });

  it("start the log day at the same time", () => {
    expect(LOG_DAY_START_HOUR * MINUTES_PER_HOUR).toBe(LOG_DAY_START_MINUTE);
  });

  it("name the same states of the alcohol-free stretch", () => {
    expect(CONTRACT_ALCOHOL_FREE_STRETCH_STATES).toEqual(
      ALCOHOL_FREE_STRETCH_STATES,
    );
  });
});

describe("the day totals of the contracts and of the domain", () => {
  it("carry the same fields, including the drinks and the split energy", () => {
    const domainFields = Object.keys(dayTotals([])).sort();
    const contractFields = Object.keys(dayTotalsSchema.shape).sort();

    expect(contractFields).toEqual(domainFields);
    expect(contractFields).toContain("alcoholicKcal");
    expect(contractFields).toContain("sugaryKcal");
    expect(contractFields).toContain("alcoholicDrinks");
    expect(
      Object.keys(dayTotalsSchema.shape.alcoholicDrinksByType.shape),
    ).toEqual(ALCOHOLIC_DRINK_TYPES);
  });
});

describe("the bounds of the contracts and of the domain", () => {
  it("agree on the serving quantity", () => {
    expect(CONTRACT_SERVING_QUANTITY_MIN).toBe(SERVING_QUANTITY_MIN);
    expect(CONTRACT_SERVING_QUANTITY_MAX).toBe(SERVING_QUANTITY_MAX);
    expect(CONTRACT_SERVINGS_PER_DAY_MAX).toBe(SERVINGS_PER_DAY_MAX);
  });

  it("agree on the ABV", () => {
    expect(CONTRACT_ABV_PERCENT_MIN).toBe(ABV_PERCENT_MIN);
    expect(CONTRACT_ABV_PERCENT_MAX).toBe(ABV_PERCENT_MAX);
    expect(ABV_PERCENT_DECIMALS).toBe(1);
  });

  it("agree on the weight", () => {
    expect(CONTRACT_WEIGHT_KG_MIN).toBe(WEIGHT_KG_MIN);
    expect(CONTRACT_WEIGHT_KG_MAX).toBe(WEIGHT_KG_MAX);
    expect(WEIGHT_KG_STEP).toBe(10 ** -WEIGHT_KG_DECIMALS);
  });

  it("agree on the mood and energy scores", () => {
    expect(CONTRACT_SCORE_MIN).toBe(SCORE_MIN);
    expect(CONTRACT_SCORE_MAX).toBe(SCORE_MAX);
  });

  it("agree on the memo", () => {
    expect(CONTRACT_MEMO_MAX_LENGTH).toBe(MEMO_MAX_LENGTH);
  });

  it("agree on the outings and the people", () => {
    expect(CONTRACT_OUTING_DESCRIPTION_MIN_LENGTH).toBe(
      OUTING_DESCRIPTION_MIN_LENGTH,
    );
    expect(CONTRACT_OUTING_DESCRIPTION_MAX_LENGTH).toBe(
      OUTING_DESCRIPTION_MAX_LENGTH,
    );
    expect(CONTRACT_OUTING_PEOPLE_MAX).toBe(OUTING_PEOPLE_MAX);
    expect(CONTRACT_OUTINGS_PER_DAY_MAX).toBe(OUTINGS_PER_DAY_MAX);
    expect(CONTRACT_PERSON_NAME_MIN_LENGTH).toBe(PERSON_NAME_MIN_LENGTH);
    expect(CONTRACT_PERSON_NAME_MAX_LENGTH).toBe(PERSON_NAME_MAX_LENGTH);
    expect(CONTRACT_PEOPLE_SEEN_WINDOW_DAYS).toBe(PEOPLE_SEEN_WINDOW_DAYS);
    expect(CONTRACT_PEOPLE_SEEN_WINDOW_DAYS).toBe(SCORE_WINDOW_DAYS);
  });

  it("agree on the weekly targets of learning and social", () => {
    expect(CONTRACT_WEEKLY_ENGLISH_EPISODES_MIN).toBe(
      WEEKLY_ENGLISH_EPISODES_MIN,
    );
    expect(CONTRACT_WEEKLY_ENGLISH_EPISODES_MAX).toBe(
      WEEKLY_ENGLISH_EPISODES_MAX,
    );
    expect(CONTRACT_WEEKLY_ENGLISH_EPISODES_DEFAULT).toBe(
      WEEKLY_ENGLISH_EPISODES_DEFAULT,
    );
    expect(CONTRACT_WEEKLY_NEW_SENSES_MIN).toBe(WEEKLY_NEW_SENSES_MIN);
    expect(CONTRACT_WEEKLY_NEW_SENSES_MAX).toBe(WEEKLY_NEW_SENSES_MAX);
    expect(CONTRACT_WEEKLY_NEW_SENSES_DEFAULT).toBe(WEEKLY_NEW_SENSES_DEFAULT);
    expect(CONTRACT_WEEKLY_OUTINGS_MIN).toBe(WEEKLY_OUTINGS_MIN);
    expect(CONTRACT_WEEKLY_OUTINGS_MAX).toBe(WEEKLY_OUTINGS_MAX);
    expect(CONTRACT_WEEKLY_OUTINGS_DEFAULT).toBe(WEEKLY_OUTINGS_DEFAULT);
    expect(CONTRACT_WEEKLY_PAGES_READ_MIN).toBe(WEEKLY_PAGES_READ_MIN);
    expect(CONTRACT_WEEKLY_PAGES_READ_MAX).toBe(WEEKLY_PAGES_READ_MAX);
    expect(CONTRACT_WEEKLY_PAGES_READ_DEFAULT).toBe(WEEKLY_PAGES_READ_DEFAULT);
  });

  it("agree on the goals", () => {
    expect(CONTRACT_WEEKLY_DRINK_LIMIT_MIN).toBe(WEEKLY_DRINK_LIMIT_MIN);
    expect(CONTRACT_WEEKLY_DRINK_LIMIT_MAX).toBe(WEEKLY_DRINK_LIMIT_MAX);
    expect(CONTRACT_WEEKLY_DRINK_LIMIT_DEFAULT).toBe(
      WEEKLY_DRINK_LIMIT_DEFAULT,
    );
    expect(CONTRACT_WEEKLY_ALCOHOL_FREE_DAYS_MIN).toBe(
      WEEKLY_ALCOHOL_FREE_DAYS_MIN,
    );
    expect(CONTRACT_WEEKLY_ALCOHOL_FREE_DAYS_MAX).toBe(
      WEEKLY_ALCOHOL_FREE_DAYS_MAX,
    );
    expect(CONTRACT_WEEKLY_ALCOHOL_FREE_DAYS_DEFAULT).toBe(
      WEEKLY_ALCOHOL_FREE_DAYS_DEFAULT,
    );
    expect(CONTRACT_TARGET_WEIGHT_KG_MIN).toBe(TARGET_WEIGHT_KG_MIN);
    expect(CONTRACT_TARGET_WEIGHT_KG_MAX).toBe(TARGET_WEIGHT_KG_MAX);
    expect(CONTRACT_WEEKLY_WEIGHT_CHANGE_KG_MIN).toBe(
      WEEKLY_WEIGHT_CHANGE_KG_MIN,
    );
    expect(CONTRACT_WEEKLY_WEIGHT_CHANGE_KG_MAX).toBe(
      WEEKLY_WEIGHT_CHANGE_KG_MAX,
    );
    expect(CONTRACT_WEEKLY_RUNNING_KM_MIN).toBe(WEEKLY_RUNNING_KM_MIN);
    expect(CONTRACT_WEEKLY_RUNNING_KM_MAX).toBe(WEEKLY_RUNNING_KM_MAX);
    expect(WEEKLY_RUNNING_KM_STEP).toBe(10 ** -WEEKLY_RUNNING_KM_DECIMALS);
  });

  it("agree on the weight and week ranges and on the corridor positions", () => {
    expect(CONTRACT_WEIGHT_RANGE_MAX_DAYS).toBe(WEIGHT_RANGE_MAX_DAYS);
    expect(CONTRACT_WEEK_RANGE_MAX_WEEKS).toBe(WEEK_RANGE_MAX_WEEKS);
    expect(CONTRACT_CORRIDOR_POSITIONS).toEqual(CORRIDOR_POSITIONS);
  });

  it("agree on the weight trend and the plan positions", () => {
    expect(CONTRACT_TREND_WINDOW_DAYS).toBe(TREND_WINDOW_DAYS);
    expect(CONTRACT_TREND_MIN_WEIGHTS).toBe(TREND_MIN_WEIGHTS);
    expect(CONTRACT_TREND_MIN_SPAN_DAYS).toBe(TREND_MIN_SPAN_DAYS);
    expect(CONTRACT_PLAN_POSITION_TOLERANCE_DAYS).toBe(
      PLAN_POSITION_TOLERANCE_DAYS,
    );
    expect(CONTRACT_PROJECTION_MAX_WEEKS).toBe(PROJECTION_MAX_WEEKS);
    expect(CONTRACT_PLAN_POSITIONS).toEqual(PLAN_POSITIONS);
  });

  it("agree on the weight thresholds and the nights of the best sleep", () => {
    expect(WEIGHT_THRESHOLD_FIRST_KG).toBe(FIRST_THRESHOLD_KG);
    expect(WEIGHT_THRESHOLD_STEP_KG).toBe(THRESHOLD_STEP_KG);
    expect(WEIGHT_THRESHOLD_LAST_WITHOUT_TARGET_KG).toBe(
      LAST_THRESHOLD_WITHOUT_TARGET_KG,
    );
    expect(CONTRACT_BEST_SLEEP_NIGHTS).toBe(BEST_SLEEP_NIGHTS);
  });

  it("agree on the range and the week", () => {
    expect(CONTRACT_DAY_RANGE_MAX_DAYS).toBe(DAY_RANGE_MAX_DAYS);
    expect(CONTRACT_DAYS_PER_WEEK).toBe(DAYS_PER_WEEK);
  });
});

describe("the plan headlines of the contracts and of the domain", () => {
  it("are the same codes and tones in the same order", () => {
    expect(CONTRACT_PLAN_HEADLINES).toEqual(PLAN_HEADLINES);
    expect(CONTRACT_PLAN_HEADLINE_TONES).toEqual(PLAN_HEADLINE_TONES);
  });
});

describe("the evolution score of the contracts and of the domain", () => {
  it("agree on the window, the change, the history and the maximum", () => {
    expect(CONTRACT_SCORE_WINDOW_DAYS).toBe(SCORE_WINDOW_DAYS);
    expect(CONTRACT_SCORE_CHANGE_DAYS).toBe(SCORE_CHANGE_DAYS);
    expect(CONTRACT_SCORE_HISTORY_MAX_WEEKS).toBe(SCORE_HISTORY_MAX_WEEKS);
    expect(CONTRACT_SCORE_MAXIMUM).toBe(SCORE_MAXIMUM);
  });

  it("agree on the pillars, their states, their criteria and their maxima", () => {
    expect(CONTRACT_SCORE_PILLARS).toEqual(SCORE_PILLARS);
    expect(CONTRACT_SCORE_PILLAR_STATES).toEqual(SCORE_PILLAR_STATES);
    expect(CONTRACT_SCORE_PILLAR_MAXIMUM).toEqual(SCORE_PILLAR_MAXIMUM);
    expect(CONTRACT_SCORE_PILLAR_CRITERIA).toEqual(SCORE_PILLAR_CRITERIA);
  });

  it("agree on the criteria and their maxima", () => {
    expect(CONTRACT_SCORE_CRITERIA).toEqual(SCORE_CRITERIA);
    expect(CONTRACT_SCORE_CRITERION_MAXIMUM).toEqual(SCORE_CRITERION_MAXIMUM);
  });

  it("agree on the weights and caps of every criterion", () => {
    expect(SCORE_SLEEP_SCORE_FULL).toBe(SLEEP_SCORE_FULL);
    expect(SCORE_ALCOHOL_FREE_DAYS_POINTS).toBe(ALCOHOL_FREE_DAYS_POINTS);
    expect(SCORE_ALCOHOL_LIMIT_WEEKS_POINTS).toBe(ALCOHOL_LIMIT_WEEKS_POINTS);
    expect(SCORE_ALCOHOL_FEWER_WEEKS_POINTS).toBe(ALCOHOL_FEWER_WEEKS_POINTS);
    expect(SCORE_RUNNING_KM_WITHOUT_GOAL).toBe(RUNNING_KM_WITHOUT_GOAL);
    expect(SCORE_WEIGHT_HEADLINE_POINTS).toEqual(WEIGHT_HEADLINE_POINTS);
  });
});
