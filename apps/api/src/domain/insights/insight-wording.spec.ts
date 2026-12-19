import { describe, expect, it } from "vitest";
import { addDays, unsafeCalendarDate } from "../calendar/calendar-date.js";
import {
  ALCOHOLIC_DRINKS,
  ALCOHOL_ENERGY,
  ALCOHOL_FREE_DAYS,
  BODY_BATTERY,
  COFFEE,
  DEEP_SLEEP,
  RESTING_HEART_RATE,
  RUNNING_DISTANCE,
  SLEEP_DURATION,
  SLEEP_SCORE,
  STEPS,
  STRESS,
  WATER,
  gymVolumeMetric,
  weightMetric,
} from "./chart-metrics.js";
import type { Fact, StreakSide } from "./fact.js";
import {
  FRENCH_SENTENCE_MAX_LENGTH,
  SENTENCE_MAX_LENGTH,
} from "./insight-thresholds.js";
import { CAUSAL_OR_MEDICAL_IN_FRENCH } from "../../../test/cautious-words.js";
import type { InsightUnit } from "./insight-values.js";
import { sentenceOf } from "./insight-wording.js";
import type { Direction, Metric, Tone } from "./metric.js";
import { type SeriesPoint, settledPoint } from "./series.js";

const TODAY = unsafeCalendarDate(2026, 11, 16);
const YESTERDAY = addDays(TODAY, -1);
const THURSDAY = unsafeCalendarDate(2026, 11, 12);
const LAST_MONDAY = unsafeCalendarDate(2026, 11, 9);

function record(
  point: SeriesPoint,
  direction: Direction,
  tone: Tone,
  periods: number,
): Fact {
  return { rule: "record", point, tone, direction, periods };
}

function streak(side: StreakSide, tone: Tone, periods: number): Fact {
  return {
    rule: "streak",
    point: settledPoint(TODAY, 0),
    tone,
    side,
    periods,
  };
}

function week(direction: Direction, tone: Tone, weeks: number): Fact {
  return {
    rule: "week",
    point: settledPoint(YESTERDAY, 0),
    tone,
    direction,
    weeks,
  };
}

function average(
  point: SeriesPoint,
  position: "inLine" | "above" | "below",
  value: number,
  periods = 30,
): Fact {
  return {
    rule: "average",
    point,
    tone: "neutral",
    position,
    average: value,
    periods,
  };
}

describe("a record sentence", () => {
  it("says best for a good high", () => {
    const sentence = sentenceOf(
      record(settledPoint(TODAY, 79), "high", "good", 15),
      SLEEP_SCORE,
      TODAY,
      "en",
    );

    expect(sentence).toEqual({
      text: "79 last night, your best in 15 nights",
      parts: [
        { text: "79", figure: true },
        { text: " last night, your best in 15 nights", figure: false },
      ],
      tone: "good",
      rule: "record",
      period: { kind: "day", date: TODAY },
    });
  });

  it("states a bad low with the direction word, never worst", () => {
    expect(
      sentenceOf(
        record(settledPoint(TODAY, 58), "low", "bad", 20),
        SLEEP_SCORE,
        TODAY,
        "en",
      ).text,
    ).toBe("58 last night, your lowest in 20 nights");
  });

  it("uses the direction word when lower is better", () => {
    const sentence = sentenceOf(
      record(settledPoint(TODAY, 52), "low", "good", 12),
      RESTING_HEART_RATE,
      TODAY,
      "en",
    );

    expect(sentence.text).toBe("52 bpm today, your lowest in 12 days");
    expect(sentence.parts).toEqual([
      { text: "52", figure: true },
      { text: " bpm today, your lowest in 12 days", figure: false },
    ]);
    expect(
      sentenceOf(
        record(settledPoint(TODAY, 64), "high", "bad", 9),
        RESTING_HEART_RATE,
        TODAY,
        "en",
      ).text,
    ).toBe("64 bpm today, your highest in 9 days");
  });

  it("counts drinks, days and cups with their own words", () => {
    expect(
      sentenceOf(
        record(settledPoint(TODAY, 9), "high", "bad", 8),
        ALCOHOLIC_DRINKS,
        TODAY,
        "en",
      ).text,
    ).toBe("9 drinks this week, your most in 8 weeks");
    expect(
      sentenceOf(
        record(settledPoint(LAST_MONDAY, 2), "low", "bad", 5),
        ALCOHOL_FREE_DAYS,
        TODAY,
        "en",
      ).text,
    ).toBe("2 days last week, your fewest in 5 weeks");
    expect(
      sentenceOf(
        record(settledPoint(YESTERDAY, 5), "high", "neutral", 9),
        COFFEE,
        TODAY,
        "en",
      ).text,
    ).toBe("5 cups yesterday, your most in 9 days");
  });

  it("names an older period by its date or its week", () => {
    expect(
      sentenceOf(
        record(settledPoint(THURSDAY, 74), "high", "good", 8),
        SLEEP_SCORE,
        TODAY,
        "en",
      ).text,
    ).toBe("74 on 12 Nov, your best in 8 nights");
    expect(
      sentenceOf(
        record(
          settledPoint(unsafeCalendarDate(2026, 11, 2), 24460),
          "high",
          "good",
          6,
        ),
        RUNNING_DISTANCE,
        TODAY,
        "en",
      ).text,
    ).toBe("24.5 km in week 45, your best in 6 weeks");
  });

  it("shows the real duration of a capped night", () => {
    const capped: SeriesPoint = {
      date: TODAY,
      value: 32400,
      shown: 33000,
      inProgress: false,
    };

    expect(
      sentenceOf(record(capped, "high", "good", 9), SLEEP_DURATION, TODAY, "en")
        .text,
    ).toBe("9 h 10 min last night, your best in 9 nights");
    expect(
      sentenceOf(
        record(settledPoint(TODAY, 15000), "low", "bad", 11),
        SLEEP_DURATION,
        TODAY,
        "en",
      ).text,
    ).toBe("4 h 10 min last night, your shortest in 11 nights");
  });

  it("names the second series of a chart", () => {
    const sentence = sentenceOf(
      record(settledPoint(TODAY, 6120), "high", "good", 12),
      DEEP_SLEEP,
      TODAY,
      "en",
    );

    expect(sentence.text).toBe(
      "Deep sleep 1 h 42 min last night, your best in 12 nights",
    );
    expect(sentence.parts).toEqual([
      { text: "Deep sleep ", figure: false },
      { text: "1 h 42 min", figure: true },
      { text: " last night, your best in 12 nights", figure: false },
    ]);
    expect(
      sentenceOf(
        record(settledPoint(TODAY, 2400), "low", "bad", 8),
        DEEP_SLEEP,
        TODAY,
        "en",
      ).text,
    ).toBe("Deep sleep 40 min last night, your least in 8 nights");
  });

  it("is about a week on a weekly chart", () => {
    expect(
      sentenceOf(
        record(settledPoint(LAST_MONDAY, 1200), "high", "good", 4),
        gymVolumeMetric("kg"),
        TODAY,
        "en",
      ),
    ).toMatchObject({
      text: "1,200 kg last week, your best in 4 weeks",
      period: { kind: "week", date: LAST_MONDAY },
    });
  });

  it("counts weigh-ins for the weight", () => {
    expect(
      sentenceOf(
        record(settledPoint(TODAY, 100.8), "low", "good", 9),
        weightMetric("lower"),
        TODAY,
        "en",
      ).text,
    ).toBe("100.8 kg today, your lowest in 9 weigh-ins");
    expect(
      sentenceOf(
        record(settledPoint(TODAY, 100.8), "low", "neutral", 9),
        weightMetric("neutral"),
        TODAY,
        "en",
      ).tone,
    ).toBe("neutral");
  });
});

describe("a streak sentence", () => {
  it("counts the periods on one side of the average", () => {
    expect(
      sentenceOf(streak("above", "good", 5), SLEEP_SCORE, TODAY, "en"),
    ).toEqual({
      text: "5 nights above your average in a row",
      parts: [
        { text: "5", figure: true },
        { text: " nights above your average in a row", figure: false },
      ],
      tone: "good",
      rule: "streak",
      period: { kind: "day", date: TODAY },
    });
    expect(sentenceOf(streak("below", "bad", 3), STEPS, TODAY, "en").text).toBe(
      "3 days below your average in a row",
    );
    expect(
      sentenceOf(streak("above", "bad", 4), ALCOHOLIC_DRINKS, TODAY, "en").text,
    ).toBe("4 weeks above your average in a row");
  });

  it("names the second series of a chart", () => {
    expect(
      sentenceOf(streak("below", "bad", 4), DEEP_SLEEP, TODAY, "en").text,
    ).toBe("4 nights of deep sleep below your average in a row");
  });

  it("is judged against the plan for the weight", () => {
    const metric = weightMetric("lower");

    expect(
      sentenceOf(streak("onPlan", "good", 5), metric, TODAY, "en").text,
    ).toBe("5 weigh-ins on plan in a row");
    expect(
      sentenceOf(streak("behindPlan", "bad", 3), metric, TODAY, "en").text,
    ).toBe("3 weigh-ins behind plan in a row");
  });
});

describe("a week sentence", () => {
  it("says best for a good high week and marks its last day", () => {
    expect(
      sentenceOf(week("high", "good", 6), SLEEP_SCORE, TODAY, "en"),
    ).toEqual({
      text: "Your best week in 6 weeks",
      parts: [
        { text: "Your best week in ", figure: false },
        { text: "6", figure: true },
        { text: " weeks", figure: false },
      ],
      tone: "good",
      rule: "week",
      period: { kind: "day", date: YESTERDAY },
    });
  });

  it("uses lowest and highest otherwise", () => {
    expect(
      sentenceOf(week("low", "bad", 4), SLEEP_SCORE, TODAY, "en").text,
    ).toBe("Your lowest week in 4 weeks");
    expect(
      sentenceOf(week("low", "good", 5), RESTING_HEART_RATE, TODAY, "en").text,
    ).toBe("Your lowest week in 5 weeks");
    expect(sentenceOf(week("high", "bad", 4), STRESS, TODAY, "en").text).toBe(
      "Your highest week in 4 weeks",
    );
  });

  it("names the second series of a chart", () => {
    expect(
      sentenceOf(week("high", "good", 4), DEEP_SLEEP, TODAY, "en").text,
    ).toBe("Your best week of deep sleep in 4 weeks");
  });
});

describe("an average sentence", () => {
  it("is in line with the average, shown in ink", () => {
    expect(
      sentenceOf(
        average(settledPoint(TODAY, 61), "inLine", 60),
        SLEEP_SCORE,
        TODAY,
        "en",
      ),
    ).toEqual({
      text: "In line with your 30-night average (60)",
      parts: [
        { text: "In line with your 30-night average (", figure: false },
        { text: "60", figure: true },
        { text: ")", figure: false },
      ],
      tone: "neutral",
      rule: "average",
      period: { kind: "day", date: TODAY },
    });
  });

  it("names the periods it averages and their unit", () => {
    expect(
      sentenceOf(
        average(settledPoint(YESTERDAY, 9900), "inLine", 9870.4),
        STEPS,
        TODAY,
        "en",
      ).text,
    ).toBe("In line with your 30-day average (9,870 steps)");
    expect(
      sentenceOf(
        average(settledPoint(LAST_MONDAY, 18000), "inLine", 18400, 12),
        RUNNING_DISTANCE,
        TODAY,
        "en",
      ).text,
    ).toBe("In line with your 12-week average (18.4 km)");
    expect(
      sentenceOf(
        average(settledPoint(TODAY, 100.8), "inLine", 100.912, 23),
        weightMetric("lower"),
        TODAY,
        "en",
      ).text,
    ).toBe("In line with your 23-weigh-in average (100.9 kg)");
    expect(
      sentenceOf(
        average(settledPoint(LAST_MONDAY, 900), "inLine", 923.33, 12),
        gymVolumeMetric("kg"),
        TODAY,
        "en",
      ).text,
    ).toBe("In line with your 12-week average (923 kg)");
  });

  it("states the value and the average outside the band, without a judgement", () => {
    expect(
      sentenceOf(
        average(settledPoint(TODAY, 56), "below", 60),
        SLEEP_SCORE,
        TODAY,
        "en",
      ),
    ).toEqual({
      text: "56 last night, 30-night average 60",
      parts: [
        { text: "56", figure: true },
        { text: " last night, 30-night average 60", figure: false },
      ],
      tone: "neutral",
      rule: "average",
      period: { kind: "day", date: TODAY },
    });
    expect(
      sentenceOf(
        average(settledPoint(YESTERDAY, 2250), "above", 1860),
        WATER,
        TODAY,
        "en",
      ).text,
    ).toBe("2.25 L yesterday, 30-day average 1.86 L");
    expect(
      sentenceOf(
        average(settledPoint(TODAY, 22260), "below", 25920),
        SLEEP_DURATION,
        TODAY,
        "en",
      ).text,
    ).toBe("6 h 11 min last night, 30-night average 7 h 12 min");
  });
});

interface Extreme {
  readonly metric: Metric;
  readonly value: number;
}

const EXTREME_VALUES: Readonly<Record<InsightUnit, number>> = {
  score: 100,
  duration: 43140,
  steps: 112480,
  distance: 142600,
  heartRate: 104,
  drinks: 24,
  days: 7,
  kilocalories: 12480,
  volume: 4250,
  cups: 12,
  weight: 124.75,
  load: 12480.25,
  reps: 1240,
  hold: 3599,
};

const EVERY_METRIC: readonly Metric[] = [
  SLEEP_SCORE,
  SLEEP_DURATION,
  DEEP_SLEEP,
  RUNNING_DISTANCE,
  STEPS,
  RESTING_HEART_RATE,
  STRESS,
  BODY_BATTERY,
  ALCOHOLIC_DRINKS,
  ALCOHOL_FREE_DAYS,
  ALCOHOL_ENERGY,
  WATER,
  COFFEE,
  gymVolumeMetric("kg"),
  gymVolumeMetric("reps"),
  gymVolumeMetric("seconds"),
  weightMetric("lower"),
  weightMetric("higher"),
  weightMetric("neutral"),
];

const EXTREMES: readonly Extreme[] = EVERY_METRIC.map((metric) => ({
  metric,
  value: EXTREME_VALUES[metric.unit],
}));

const DATES = [
  TODAY,
  YESTERDAY,
  LAST_MONDAY,
  unsafeCalendarDate(2026, 9, 30),
  unsafeCalendarDate(2026, 6, 22),
];
const TONES: readonly Tone[] = ["good", "bad", "neutral"];
const DIRECTIONS: readonly Direction[] = ["high", "low"];
const SIDES: readonly StreakSide[] = ["above", "below", "onPlan", "behindPlan"];
const LONGEST_SPAN = 365;
const LONGEST_WEEK_SPAN = 52;

function everyFact({ metric, value }: Extreme): readonly Fact[] {
  return DATES.flatMap((date) => {
    const point = settledPoint(date, value);
    return [
      ...DIRECTIONS.flatMap((direction) =>
        TONES.map((tone) => record(point, direction, tone, LONGEST_SPAN)),
      ),
      ...SIDES.map((side) => streak(side, "good", LONGEST_SPAN)),
      ...DIRECTIONS.flatMap((direction) =>
        TONES.map((tone) => week(direction, tone, LONGEST_WEEK_SPAN)),
      ),
      ...(metric.comparedWithAverage
        ? [
            average(point, "inLine", value),
            average(point, "above", value),
            average(point, "below", value),
          ]
        : []),
    ];
  });
}

describe("every sentence", () => {
  const sentences = EXTREMES.flatMap((extreme) =>
    everyFact(extreme).map((fact) =>
      sentenceOf(fact, extreme.metric, TODAY, "en"),
    ),
  );

  it("is written for every metric, rule, direction and date", () => {
    const compared = EVERY_METRIC.filter(
      (metric) => metric.comparedWithAverage,
    );

    expect(sentences).toHaveLength(
      (EVERY_METRIC.length * 16 + compared.length * 3) * DATES.length,
    );
    expect(compared).toHaveLength(EVERY_METRIC.length - 1);
  });

  it("holds in sixty characters with the largest values", () => {
    const tooLong = sentences
      .map((sentence) => sentence.text)
      .filter((text) => text.length > SENTENCE_MAX_LENGTH);

    expect(SENTENCE_MAX_LENGTH).toBe(60);
    expect(tooLong).toEqual([]);
  });

  it("has no exclamation mark, no emoji and no judgement beyond best", () => {
    for (const { text } of sentences) {
      expect(text).toMatch(/^[\x20-\x7e]+$/);
      expect(text).not.toMatch(/!|worst|bad|poor|great|good|only/i);
    }
  });

  it("is the text of its parts and shows exactly one figure", () => {
    for (const sentence of sentences) {
      expect(sentence.parts.map((part) => part.text).join("")).toBe(
        sentence.text,
      );
      expect(sentence.parts.filter((part) => part.figure)).toHaveLength(1);
    }
  });
});

describe("every sentence in French", () => {
  const sentences = EXTREMES.flatMap((extreme) =>
    everyFact(extreme).map((fact) =>
      sentenceOf(fact, extreme.metric, TODAY, "fr"),
    ),
  );

  it("holds in eighty characters with the largest values", () => {
    const tooLong = sentences
      .map((sentence) => sentence.text)
      .filter((text) => text.length > FRENCH_SENTENCE_MAX_LENGTH);

    expect(FRENCH_SENTENCE_MAX_LENGTH).toBe(80);
    expect(tooLong).toEqual([]);
  });

  it("is the text of its parts and shows exactly one figure", () => {
    for (const sentence of sentences) {
      expect(sentence.parts.map((part) => part.text).join("")).toBe(
        sentence.text,
      );
      expect(sentence.parts.filter((part) => part.figure)).toHaveLength(1);
    }
  });

  it("gives no reason, no advice and no judgement", () => {
    expect(
      sentences.filter(({ text }) => CAUSAL_OR_MEDICAL_IN_FRENCH.test(text)),
    ).toEqual([]);
  });

  it("is natural French for each rule", () => {
    const french = (fact: Fact, metric: Metric): string =>
      sentenceOf(fact, metric, TODAY, "fr").text.replace(
        /[\u00a0\u202f]/g,
        " ",
      );
    const point = settledPoint(TODAY, 12480);

    expect(french(record(point, "high", "good", 15), STEPS)).toBe(
      "12 480 pas aujourd’hui, votre record sur 15 jours",
    );
    expect(french(record(point, "low", "bad", 15), STEPS)).toBe(
      "12 480 pas aujourd’hui, votre minimum sur 15 jours",
    );
    expect(french(streak("above", "good", 5), DEEP_SLEEP)).toBe(
      "5 nuits de sommeil profond d’affilée au-dessus de votre moyenne",
    );
    expect(french(week("high", "good", 8), SLEEP_SCORE)).toBe(
      "Votre meilleure semaine sur 8 semaines",
    );
    expect(french(week("low", "bad", 8), SLEEP_SCORE)).toBe(
      "Votre semaine la plus basse sur 8 semaines",
    );
    expect(french(average(point, "inLine", 9800), STEPS)).toBe(
      "Proche de votre moyenne sur 30 jours (9 800 pas)",
    );
    expect(french(average(point, "above", 9800), STEPS)).toBe(
      "12 480 pas aujourd’hui, moyenne de 9 800 pas sur 30 jours",
    );
  });
});
