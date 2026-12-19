import { describe, expect, it } from "vitest";
import { drinkKind, drinkGroups } from "./drink-catalog";
import type { DrinkLine } from "./drink-lines";
import {
  alcoholLine,
  alcoholPeriod,
  currentPeriod,
  dayDistance,
  drinkTotal,
  drinksSummary,
  sizePillLabel,
  weighInSummary,
  weightDifference,
} from "./entry-summaries";
import { englishWording } from "../../style";

const LINES: readonly DrinkLine[] = [
  { type: "water", sizeMl: 250, abvPercent: null, quantity: 8 },
  { type: "coffee", sizeMl: null, abvPercent: null, quantity: 4 },
  { type: "beer", sizeMl: 330, abvPercent: 5, quantity: 2 },
  { type: "beer", sizeMl: 330, abvPercent: 8.5, quantity: 1 },
];

describe("the drink groups", () => {
  it("split the drinks into every day and alcohol", () => {
    expect(
      drinkGroups.map((group) => [
        englishWording.messages.entry.drinks.groups[group.name],
        group.kinds.map((kind) => kind.type),
      ]),
    ).toEqual([
      ["Every day", ["water", "coffee", "soda"]],
      ["Alcohol", ["beer", "wine", "spirits"]],
    ]);
  });
});

describe("drinkTotal", () => {
  it("gives the total of a type, every ABV included", () => {
    expect(drinkTotal(drinkKind("beer"), LINES, englishWording)).toBe("99 cl");
    expect(drinkTotal(drinkKind("water"), LINES, englishWording)).toBe("2 L");
    expect(drinkTotal(drinkKind("coffee"), LINES, englishWording)).toBe(
      "4 cups",
    );
  });

  it("gives nothing for a type without a serving", () => {
    expect(drinkTotal(drinkKind("soda"), LINES, englishWording)).toBeNull();
    expect(drinkTotal(drinkKind("coffee"), [], englishWording)).toBeNull();
  });
});

describe("drinksSummary", () => {
  it("lists the totals of the day in the catalog order", () => {
    expect(drinksSummary(LINES, englishWording)).toBe(
      "2 L water · 4 cups · 99 cl beer",
    );
  });

  it("is empty without drinks", () => {
    expect(drinksSummary([], englishWording)).toBe("");
  });
});

describe("the last weigh-in", () => {
  const thursday = { date: "2026-11-12", weightKg: 101.2 };

  it("names a recent weigh-in by its weekday", () => {
    expect(weighInSummary(thursday, "2026-11-13", englishWording)).toBe(
      "Last weigh-in Thu · 101.2 kg",
    );
    expect(weighInSummary(thursday, "2026-11-18", englishWording)).toBe(
      "Last weigh-in Thu · 101.2 kg",
    );
  });

  it("names an older weigh-in by its date", () => {
    expect(weighInSummary(thursday, "2026-11-19", englishWording)).toBe(
      "Last weigh-in 12 Nov · 101.2 kg",
    );
  });

  it("says when there is none", () => {
    expect(weighInSummary(null, "2026-11-13", englishWording)).toBe(
      "No earlier weigh-in",
    );
  });

  it("gives the difference from the last weigh-in", () => {
    expect(weightDifference(101, thursday, "2026-11-13", englishWording)).toBe(
      "−0.2 kg since Thu",
    );
    expect(
      weightDifference(101.45, thursday, "2026-11-13", englishWording),
    ).toBe("+0.25 kg since Thu");
  });

  it("gives no difference without a weight or an earlier weigh-in", () => {
    expect(
      weightDifference(null, thursday, "2026-11-13", englishWording),
    ).toBeNull();
    expect(
      weightDifference(101, null, "2026-11-13", englishWording),
    ).toBeNull();
  });
});

describe("alcoholLine", () => {
  it("gives today's drinks and energy and the week against the max", () => {
    expect(
      alcoholLine(
        { alcoholicDrinks: 3, alcoholicKcal: 645 },
        { drinks: 3, limitDrinks: 7 },
        currentPeriod(englishWording),
        englishWording,
      ),
    ).toEqual({
      dayLabel: "Today",
      dayDrinks: "3 drinks",
      dayEnergy: "645 kcal",
      week: "This week 3 of 7 max",
    });
  });

  it("counts a single drink in the singular", () => {
    expect(
      alcoholLine(
        { alcoholicDrinks: 1, alcoholicKcal: 215 },
        { drinks: 1, limitDrinks: 7 },
        currentPeriod(englishWording),
        englishWording,
      ).dayDrinks,
    ).toBe("1 drink");
  });

  it("says by how many drinks the week is over its max, never what is left", () => {
    const over = alcoholLine(
      { alcoholicDrinks: 2, alcoholicKcal: 430 },
      { drinks: 9, limitDrinks: 7 },
      currentPeriod(englishWording),
      englishWording,
    );
    const atMax = alcoholLine(
      { alcoholicDrinks: 2, alcoholicKcal: 430 },
      { drinks: 7, limitDrinks: 7 },
      currentPeriod(englishWording),
      englishWording,
    );

    expect(over.week).toBe("This week 9 of 7 max · 2 over your max");
    expect(atMax.week).toBe("This week 7 of 7 max");
    expect(`${over.week}${atMax.week}`).not.toMatch(/left/i);
  });

  it("says when no max is set", () => {
    expect(
      alcoholLine(
        { alcoholicDrinks: 1, alcoholicKcal: 142 },
        { drinks: 6, limitDrinks: null },
        currentPeriod(englishWording),
        englishWording,
      ).week,
    ).toBe("This week 6 drinks · No max set");
  });

  it("reads zero while the day and the week load", () => {
    expect(
      alcoholLine(
        undefined,
        undefined,
        currentPeriod(englishWording),
        englishWording,
      ),
    ).toEqual({
      dayLabel: "Today",
      dayDrinks: "0 drinks",
      dayEnergy: "0 kcal",
      week: "This week –",
    });
  });

  it("names the day and the week it is given", () => {
    expect(
      alcoholLine(
        { alcoholicDrinks: 2, alcoholicKcal: 430 },
        { drinks: 5, limitDrinks: 7 },
        { day: "This day", week: "Week 45" },
        englishWording,
      ),
    ).toMatchObject({ dayLabel: "This day", week: "Week 45 5 of 7 max" });
  });
});

describe("alcoholPeriod", () => {
  it("is today and this week for the current day, and while today is unknown", () => {
    expect(alcoholPeriod("2026-11-11", "2026-11-11", englishWording)).toEqual(
      currentPeriod(englishWording),
    );
    expect(alcoholPeriod("2026-11-11", undefined, englishWording)).toEqual(
      currentPeriod(englishWording),
    );
    expect(currentPeriod(englishWording)).toEqual({
      day: "Today",
      week: "This week",
    });
  });

  it("is this day for another day of the current week", () => {
    expect(alcoholPeriod("2026-11-09", "2026-11-11", englishWording)).toEqual({
      day: "This day",
      week: "This week",
    });
  });

  it("names the week of a day of a past week", () => {
    expect(alcoholPeriod("2026-11-08", "2026-11-11", englishWording)).toEqual({
      day: "This day",
      week: "Week 45",
    });
  });
});

describe("sizePillLabel", () => {
  it("writes the unit on the last size only, and keeps the full name", () => {
    expect(sizePillLabel("beer", 500, englishWording)).toEqual({
      label: "50",
      accessibleLabel: "50 cl",
    });
    expect(sizePillLabel("beer", 250, englishWording)).toEqual({
      label: "25 cl",
      accessibleLabel: "25 cl",
    });
    expect(sizePillLabel("wine", 125, englishWording)).toEqual({
      label: "12.5 cl",
      accessibleLabel: "12.5 cl",
    });
  });
});

describe("dayDistance", () => {
  it("tells how far the edited day is from today", () => {
    expect(dayDistance("2026-11-13", "2026-11-13", englishWording)).toBe(
      "Today",
    );
    expect(dayDistance("2026-11-12", "2026-11-13", englishWording)).toBe(
      "Yesterday",
    );
    expect(dayDistance("2026-11-10", "2026-11-13", englishWording)).toBe(
      "3 days ago",
    );
  });
});
