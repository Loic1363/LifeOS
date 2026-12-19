import { describe, expect, it } from "vitest";
import {
  CAUSAL_OR_MEDICAL,
  CAUSAL_OR_MEDICAL_IN_FRENCH,
} from "../../../test/cautious-words.js";
import { unsafeCalendarDate } from "../calendar/calendar-date.js";
import { EMPTY_GOALS } from "../goals/goals.js";
import { aftermathNotReady, aftermathSentence } from "./aftermath-wording.js";
import { differenceInWords } from "./best-days.js";
import { differenceTexts } from "./difference-wording.js";
import { habitNotReady, habitSentence } from "./drivers.js";
import { goalSentence, weekSoFarSentence } from "./goal-wording.js";
import { HABIT_KEYS } from "./habits.js";
import { linkSentence, linkText } from "./link-wording.js";
import {
  LINK_CANDIDATES,
  LINK_DELAYS,
  LINK_DIRECTIONS,
} from "./series-links.js";
import { STATISTIC_SERIES_KEYS } from "./statistic-series.js";
import { sentencePeriodText } from "./statistics-period.js";
import { statisticsWordsOf } from "./statistics-words.js";

const WORDS = statisticsWordsOf("fr");
const LAST_90_DAYS = "sur les 90 derniers jours";
const CLEAR_DROP = { value: -13, low: -17, high: -8, clear: true };
const GOALS = { ...EMPTY_GOALS, targetWeightKg: 92.5, weeklyRunningKm: 18 };
const WEEK = {
  targets: [
    { key: "gym" as const, amount: 1, target: 3 },
    { key: "englishEpisodes" as const, amount: 2, target: 5 },
    { key: "reading" as const, amount: 18, target: 70 },
    { key: "running" as const, amount: 5.25, target: 18 },
  ],
  drinks: { count: 3, limit: 7 },
};

function plain(text: string | null): string | null {
  return text?.replace(/[\u00a0\u202f]/g, " ") ?? null;
}

function cellsOf(values: readonly (number | null)[]) {
  return values.map((value) => ({
    difference: {
      value: value ?? 1,
      low: -1,
      high: 2,
      clear: value !== null,
    },
  }));
}

describe("the French words of a link", () => {
  it("say the two series, the direction, the period and the delay", () => {
    const link = {
      first: "alcoholicDrinks",
      second: "sleepScore",
      direction: "opposite",
      delay: "nextNight",
    } as const;

    expect(linkText(link, "fr")).toBe(
      "Plus de verres d’alcool vont de pair avec un score de sommeil plus bas",
    );
    expect(linkSentence(link, LAST_90_DAYS, "fr")).toBe(
      "Sur les 90 derniers jours, plus de verres d’alcool vont de pair avec un score de sommeil plus bas la nuit suivante.",
    );
    expect(linkSentence(link, LAST_90_DAYS, "fr", "low")).toBe(
      "Sur les 90 derniers jours, moins de verres d’alcool vont de pair avec un score de sommeil plus élevé la nuit suivante.",
    );
  });
});

describe("the French words of a period", () => {
  it("count the days, or name the start", () => {
    const period = {
      from: unsafeCalendarDate(2026, 12, 1),
      to: unsafeCalendarDate(2026, 12, 19),
      days: 19,
    };

    expect(sentencePeriodText(period, "fr")).toBe("depuis le 1er déc.");
    expect(sentencePeriodText({ ...period, days: 90 }, "fr")).toBe(
      "sur les 90 derniers jours",
    );
  });
});

describe("the French words of a difference", () => {
  it("follow the decimal comma, the plural and the unit", () => {
    expect(differenceTexts("sleepScore", CLEAR_DROP, "fr")).toEqual({
      text: "−13 points",
      intervalText: "de −17 à −8 points",
    });
    expect(
      differenceTexts(
        "alcoholicDrinks",
        { value: -1.4, low: -2, high: -0.8 },
        "fr",
      ),
    ).toEqual({ text: "−1,4 verre", intervalText: "de −2 à −0,8 verres" });
    expect(
      differenceTexts("energy", { value: -0.9, low: -1.2, high: -0.6 }, "fr")
        .text,
    ).toBe("−0,9 sur 5");
    expect(
      plain(
        differenceTexts(
          "steps",
          { value: 12480, low: 11000, high: 14000 },
          "fr",
        ).text,
      ),
    ).toBe("+12 480 pas");
    expect(
      plain(
        differenceTexts(
          "sleepDuration",
          { value: -4800, low: -6000, high: -3600 },
          "fr",
        ).intervalText,
      ),
    ).toBe("de −1 h 40 min à −1 h");
  });
});

describe("the French sentences of the tabs", () => {
  it("say of a habit that it goes with a difference", () => {
    expect(
      habitSentence(
        "sleepScore",
        { habit: "severalAlcoholicDrinks", difference: CLEAR_DROP },
        "fr",
      ),
    ).toBe(
      "3 verres d’alcool ou plus vont de pair avec un score de sommeil plus bas la nuit suivante (−13 points)",
    );
    expect(
      habitSentence(
        "energy",
        {
          habit: "anyAlcoholicDrink",
          difference: { value: -0.9, low: -1.2, high: -0.6, clear: true },
        },
        "fr",
      ),
    ).toBe(
      "au moins un verre d’alcool va de pair avec moins d’énergie le lendemain (−0,9 sur 5)",
    );
  });

  it("say what sets the best days apart", () => {
    const line = differenceInWords(
      {
        key: "awakeTime",
        momentText: WORDS.bestDayMoments.nightBefore,
        difference: { value: -720, low: -900, high: -300, clear: true },
      },
      "fr",
    );

    expect(
      plain(WORDS.bestAgainstWorst("humeur", 4, 2, [line, "b", "c"])),
    ).toBe(
      "Les jours où votre humeur est à 4 ou plus, par rapport à 2 ou moins : moins de temps éveillé la nuit précédente (−12 min), b et c.",
    );
  });

  it("say until when an outcome stays clear, by day and by night", () => {
    expect(
      plain(
        aftermathSentence(
          "anyAlcoholicDrink",
          [
            { outcome: "sleepScore", cells: cellsOf([-13, -6, null, null]) },
            { outcome: "energy", cells: cellsOf([null, -1, null, null]) },
            { outcome: "mood", cells: cellsOf([null, null, null, null]) },
          ],
          "fr",
        ),
      ),
    ).toBe(
      "Net après au moins un verre d’alcool : un score de sommeil plus bas jusqu’à la deuxième nuit et moins d’énergie jusqu’au lendemain. Rien n’est net pour l’autre mesure.",
    );
  });

  it.each([
    [[1, null, null, null], "seulement le jour même"],
    [[null, 1, 1, 1], "jusqu’au troisième jour"],
    [[null, null, 1, null], "seulement le surlendemain"],
    [[null, null, 1, 1], "seulement du surlendemain au troisième jour"],
  ])("word the stretch %j", (values, duration) => {
    expect(
      plain(
        aftermathSentence(
          "run",
          [{ outcome: "energy", cells: cellsOf(values) }],
          "fr",
        ),
      ),
    ).toBe(`Net après une course : plus d’énergie ${duration}.`);
  });

  it("never end with two full stops after a short month", () => {
    const since = WORDS.since("25 nov.");

    expect(WORDS.nothingBetterSince(since)).toBe(
      "Rien ne va nettement mieux depuis le 25 nov.",
    );
    expect(plain(WORDS.recentAverage(7, "9 200 pas", "7 500 pas", since))).toBe(
      "7 derniers jours, moyenne par jour : 9 200 pas, contre 7 500 pas depuis le 25 nov.",
    );
  });

  it("count the days still missing with the French plural", () => {
    expect(plain(WORDS.progressTooEarly(14, 1))).toBe(
      "La progression compare vos 14 premiers jours à vos 14 derniers jours : encore 1 jour avant de pouvoir comparer.",
    );
    expect(WORDS.tooFewBestDays(20, 2)).toContain("encore 2 jours.");
  });
});

describe("the French sentences of the goals", () => {
  it("say the target of the week and how far it is", () => {
    expect(plain(goalSentence("weight", GOALS, "fr"))).toBe(
      "Votre poids visé : 92,5 kg.",
    );
    expect(plain(goalSentence("gymSets", GOALS, "fr"))).toBe(
      "Votre objectif de la semaine : 3 séances de gym.",
    );
    expect(plain(weekSoFarSentence("runningDistance", WEEK, "fr"))).toBe(
      "Cette semaine, pour l’instant : 5,3 km sur 18.",
    );
    expect(plain(weekSoFarSentence("alcoholicDrinks", WEEK, "fr"))).toBe(
      "Cette semaine, pour l’instant : 3 verres sur 7 au maximum.",
    );
    expect(plain(WORDS.milestone(100, 0.6, 6))).toBe(
      "Prochain palier de poids : 100 kg, encore 0,6 kg, dans environ 6 semaines à votre rythme actuel.",
    );
  });
});

describe("the French wording rules", () => {
  const links = LINK_CANDIDATES.flatMap(({ first, second }) =>
    LINK_DELAYS.flatMap((delay) =>
      LINK_DIRECTIONS.flatMap((direction) =>
        (["high", "low"] as const).map((side) =>
          linkSentence(
            { first, second, delay, direction },
            LAST_90_DAYS,
            "fr",
            side,
          ),
        ),
      ),
    ),
  );
  const habits = HABIT_KEYS.flatMap((habit) =>
    STATISTIC_SERIES_KEYS.map((measure) =>
      habitSentence(measure, { habit, difference: CLEAR_DROP }, "fr"),
    ),
  );
  const aftermaths = HABIT_KEYS.flatMap((trigger) =>
    STATISTIC_SERIES_KEYS.flatMap((outcome) =>
      [
        [-1, null],
        [1, 1],
        [null, null, 1],
        [null, null],
      ].map((values) =>
        aftermathSentence(trigger, [{ outcome, cells: cellsOf(values) }], "fr"),
      ),
    ),
  );
  const readings = STATISTIC_SERIES_KEYS.flatMap((key) => [
    WORDS.series[key].readingOf(0),
    WORDS.series[key].readingOf(1),
    WORDS.series[key].readingOf(7200),
    goalSentence(key, GOALS, "fr") ?? "",
    weekSoFarSentence(key, WEEK, "fr") ?? "",
  ]);
  const others = [
    habitNotReady("fr"),
    aftermathNotReady("fr"),
    WORDS.noHabitClear,
    WORDS.noSeriesClear,
    WORDS.daysTooAlike,
    WORDS.tooFewBestDays(20, 3),
    WORDS.progressTooEarly(14, 3),
    WORDS.nothingBetterSince(LAST_90_DAYS),
    WORDS.milestone(100, 0.6, 6),
  ];
  const every = [...links, ...habits, ...aftermaths, ...readings, ...others];

  it("never speak of causes and never advise", () => {
    expect(every.length).toBeGreaterThan(2000);
    expect(
      every.filter((text) => CAUSAL_OR_MEDICAL_IN_FRENCH.test(text)),
    ).toEqual([]);
  });

  it("say of every link and every habit that one goes with the other", () => {
    expect(
      [...links, ...habits].filter(
        (text) => !/ (?:va|vont) de pair avec /.test(text),
      ),
    ).toEqual([]);
  });

  it("leave no English word and keep the French apostrophe", () => {
    expect(
      every.filter((text) =>
        /\b(?:the|with|day|days|night|your|and|drinks?|week)\b|'/.test(text),
      ),
    ).toEqual([]);
  });

  it("would catch a cause or an advice in either language", () => {
    for (const text of [
      "cause un sommeil plus court",
      "améliore votre sommeil",
      "grâce à la course",
      "Évitez le café",
      "bon pour la santé",
    ]) {
      expect(CAUSAL_OR_MEDICAL_IN_FRENCH.test(text), text).toBe(true);
    }
    expect(CAUSAL_OR_MEDICAL_IN_FRENCH.test("la nuit suivante")).toBe(false);
    expect(CAUSAL_OR_MEDICAL.test("improves your sleep")).toBe(true);
  });
});
