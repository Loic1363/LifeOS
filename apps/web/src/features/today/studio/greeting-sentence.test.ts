import type { GarminDay } from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import { SCORE } from "../../../../test/score-fixtures";
import { englishWording, wordingOf } from "../../../style";
import type { DayLine } from "../day-list-model";
import type { AtlasDayGroup } from "../atlas/atlas-day-list";
import {
  firstNameOf,
  greetingFactsOf,
  greetingSentence,
  greetingTitle,
  otherDaySentence,
  otherDayTitle,
  routineFactsOf,
  stretchDaysOf,
  type GreetingFacts,
} from "./greeting-sentence";

const french = wordingOf("fr");

const NOTHING: GreetingFacts = {
  night: null,
  routines: { open: [], closed: [] },
  stretchDays: null,
  scoreChange: null,
  steps: null,
  bedtime: null,
};

const FULL: GreetingFacts = {
  night: { seconds: 7 * 3600 + 12 * 60, score: 83 },
  routines: {
    open: ["Weigh in", "Read 20 pages", "Run 5 km"],
    closed: [{ name: "Push day", done: true }],
  },
  stretchDays: 6,
  scoreChange: { points: 38, days: 30 },
  steps: 8412,
  bedtime: "22:45",
};

function routineLine(name: string, changes: Partial<DayLine> = {}): DayLine {
  return {
    key: name,
    mark: "planned",
    markLabel: "Planned",
    name,
    area: "home",
    areaLabel: "Home",
    value: "Any time",
    action: {
      kind: "occurrence",
      occurrence: {} as never,
    },
    ...changes,
  };
}

describe("greetingTitle", () => {
  it("greets by period with the first name, or alone without one", () => {
    expect(greetingTitle("morning", "Alex", englishWording)).toBe(
      "Good morning, Alex",
    );
    expect(greetingTitle("afternoon", "Alex", englishWording)).toBe(
      "Good afternoon, Alex",
    );
    expect(greetingTitle("evening", null, englishWording)).toBe("Good evening");
    expect(greetingTitle("night", "Alex", french)).toBe("Bonne nuit, Alex");
    expect(greetingTitle("afternoon", "Alex", french)).toBe(
      "Bon après-midi, Alex",
    );
  });

  it("takes the first word of the display name", () => {
    expect(firstNameOf("  Alex Martin ")).toBe("Alex");
    expect(firstNameOf("")).toBeNull();
    expect(firstNameOf(undefined)).toBeNull();
  });
});

describe("greetingSentence", () => {
  it("puts the clauses of each period in their order", () => {
    expect(greetingSentence("morning", FULL, englishWording)).toBe(
      "7 h 12 min of sleep (score 83) and 4 routines today, starting with Weigh in.",
    );
    expect(greetingSentence("afternoon", FULL, englishWording)).toBe(
      "6 days without a drink, 3 routines left and a score up 38 points in 30 days.",
    );
    expect(greetingSentence("evening", FULL, englishWording)).toBe(
      "3 routines left before bed and 8,412 steps so far today.",
    );
    expect(greetingSentence("night", FULL, englishWording)).toBe(
      "Your bedtime goal is 22:45 and Weigh in is still open.",
    );
  });

  it("skips a clause whose data is missing", () => {
    expect(
      greetingSentence(
        "morning",
        { ...FULL, night: { seconds: 25_200, score: null } },
        englishWording,
      ),
    ).toBe("7 h of sleep and 4 routines today, starting with Weigh in.");
    expect(
      greetingSentence("morning", { ...FULL, night: null }, englishWording),
    ).toBe("4 routines today, starting with Weigh in.");
    expect(
      greetingSentence(
        "afternoon",
        { ...FULL, stretchDays: 0, routines: { open: [], closed: [] } },
        englishWording,
      ),
    ).toBe("A score up 38 points in 30 days.");
    expect(
      greetingSentence("night", { ...FULL, bedtime: null }, englishWording),
    ).toBe("Weigh in is still open.");
  });

  it("says a score down or unchanged, and one routine in the singular", () => {
    expect(
      greetingSentence(
        "afternoon",
        {
          ...NOTHING,
          stretchDays: 1,
          routines: { open: ["Laundry"], closed: [] },
          scoreChange: { points: -12, days: 30 },
        },
        englishWording,
      ),
    ).toBe(
      "1 day without a drink, 1 routine left and a score down 12 points in 30 days.",
    );
    expect(
      greetingSentence(
        "afternoon",
        { ...NOTHING, scoreChange: { points: 0, days: 30 } },
        englishWording,
      ),
    ).toBe("A score unchanged in 30 days.");
    expect(
      greetingSentence(
        "morning",
        { ...NOTHING, routines: { open: ["Laundry"], closed: [] } },
        englishWording,
      ),
    ).toBe("1 routine today: Laundry.");
  });

  it("counts the routines of the day from a closed one when none is open", () => {
    expect(
      greetingSentence(
        "morning",
        {
          ...NOTHING,
          routines: {
            open: [],
            closed: [
              { name: "Push day", done: true },
              { name: "Vacuum", done: false },
            ],
          },
        },
        englishWording,
      ),
    ).toBe("2 routines today, starting with Push day.");
  });

  it("falls back on a neutral sentence when nothing applies", () => {
    for (const period of [
      "morning",
      "afternoon",
      "evening",
      "night",
    ] as const) {
      expect(greetingSentence(period, NOTHING, englishWording)).toBe(
        "Here is your day.",
      );
      expect(greetingSentence(period, NOTHING, french)).toBe(
        "Voici votre journée.",
      );
    }
  });

  it("writes the same clauses in French", () => {
    expect(greetingSentence("morning", FULL, french)).toBe(
      "7\u00a0h\u00a012\u00a0min de sommeil (score 83) et 4 routines aujourd’hui, à commencer par Weigh in.",
    );
    expect(greetingSentence("afternoon", FULL, french)).toBe(
      "6 jours sans alcool, 3 routines restantes et un score en hausse de 38 points en 30 jours.",
    );
    expect(greetingSentence("evening", FULL, french)).toBe(
      "3 routines à faire avant de dormir et 8\u202f412 pas aujourd’hui pour l’instant.",
    );
    expect(greetingSentence("night", FULL, french)).toBe(
      "Votre objectif de coucher est 22:45 et Weigh in reste à faire.",
    );
  });
});

describe("another day", () => {
  it("is titled by its long date", () => {
    expect(otherDayTitle("2026-12-23", englishWording)).toBe(
      "Wednesday 23 December",
    );
    expect(otherDayTitle("2026-12-23", french)).toBe("Mercredi 23 décembre");
  });

  it("sums the day up with the same building blocks", () => {
    expect(otherDaySentence(FULL, englishWording)).toBe(
      "7 h 12 min of sleep (score 83), 1 of 4 routines done and 8,412 steps.",
    );
    expect(otherDaySentence(FULL, french)).toBe(
      "7\u00a0h\u00a012\u00a0min de sommeil (score 83), 1 routine faite sur 4 et 8\u202f412 pas.",
    );
    expect(otherDaySentence(NOTHING, englishWording)).toBe("Here is that day.");
  });
});

describe("the facts of the greeting", () => {
  it("reads the open and closed routines of the list, without the next routine", () => {
    const groups: AtlasDayGroup[] = [
      {
        key: "todo",
        title: "To do",
        lines: [
          routineLine("Weigh in"),
          routineLine("Next one", { uncounted: true }),
          routineLine("Log drinks", {
            action: { kind: "log", section: "drinks", label: "Log drinks" },
          }),
        ],
      },
      {
        key: "watch",
        title: "To watch",
        lines: [routineLine("Laundry")],
      },
      {
        key: "closed",
        title: "Closed",
        lines: [
          routineLine("Push day", { mark: "done" }),
          routineLine("Vacuum", { mark: "declined" }),
        ],
      },
    ];
    expect(routineFactsOf(groups)).toEqual({
      open: ["Weigh in"],
      closed: [
        { name: "Push day", done: true },
        { name: "Vacuum", done: false },
      ],
    });
  });

  it("counts the running stretch in whole days", () => {
    const start = "2026-12-20T10:00:00.000Z";
    const stretch = {
      state: "counting",
      currentStretchStart: start,
      longestStretch: { start, end: null },
    } as const;
    expect(
      stretchDaysOf(stretch as never, new Date("2026-12-26T09:59:00.000Z")),
    ).toBe(5);
    expect(
      stretchDaysOf(stretch as never, new Date("2026-12-26T10:00:00.000Z")),
    ).toBe(6);
    expect(stretchDaysOf(undefined, new Date())).toBeNull();
  });

  it("takes the night, the steps, the bedtime and the change of the score", () => {
    const garminDay = {
      date: "2026-12-26",
      steps: 4200,
      sleep: { totalSeconds: 27_000, score: null },
    } as unknown as GarminDay;
    const facts = greetingFactsOf({
      garminDay,
      groups: [],
      stretch: undefined,
      score: SCORE,
      bedtime: null,
      now: new Date(),
    });
    expect(facts).toEqual({
      night: { seconds: 27_000, score: null },
      routines: { open: [], closed: [] },
      stretchDays: null,
      scoreChange: { points: 38, days: 30 },
      steps: 4200,
      bedtime: null,
    });
    expect(
      greetingFactsOf({
        garminDay: undefined,
        groups: [],
        stretch: undefined,
        score: undefined,
        bedtime: undefined,
        now: new Date(),
      }),
    ).toEqual(NOTHING);
  });
});
