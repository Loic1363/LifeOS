import { describe, expect, it } from "vitest";
import {
  HUNDRED_PAGES_A_WEEK,
  type StoredSample,
  THREE_TIMES_A_WEEK,
  TUESDAY_EVENING,
  amountsOn,
  day,
  onDays,
  onWeekdays,
  samplePlan,
  timeOfPeriod,
  timelineInput,
  told,
  toldAll,
  windowOf,
} from "../../../test/plan-samples.js";
import { formatCalendarDate } from "../calendar/calendar-date.js";
import { formatIssuePath } from "../validation/issue.js";
import {
  type ActionContext,
  type OccurrenceAction,
  actionLimits,
  applyAction,
  nextOpenOccurrence,
} from "./occurrence-actions.js";
import { type PlanOccurrence, occurrenceDueOn } from "./occurrence.js";
import type { Plan } from "./plan.js";
import type { PlanEvidence } from "./plan-evidence.js";
import { planTimeline } from "./plan-timeline.js";
import type { DateSpan } from "./rhythm-dates.js";

const TIDY: Plan = samplePlan();
const GYM: Plan = samplePlan({ category: "gym", rhythm: TUESDAY_EVENING });
const GYM_EVERY_TWO_WEEKS: Plan = samplePlan({
  category: "gym",
  rhythm: onWeekdays([2], { everyWeeks: 2 }),
});
const READING: Plan = samplePlan({
  category: "reading",
  rhythm: HUNDRED_PAGES_A_WEEK,
  activeFrom: day("2026-11-30"),
});
const TIDY_THREE_TIMES: Plan = samplePlan({
  rhythm: THREE_TIMES_A_WEEK,
  activeFrom: day("2026-11-30"),
});
const GYM_THREE_TIMES: Plan = samplePlan({
  category: "gym",
  rhythm: THREE_TIMES_A_WEEK,
  activeFrom: day("2026-11-30"),
});

const FIRST_WEEK = ["2026-11-30", "2026-12-06"] as const;

function contextOf(
  plan: Plan,
  today: string,
  stored: readonly StoredSample[] = [],
  evidence: Partial<PlanEvidence> = {},
): ActionContext {
  const input = timelineInput({
    plan,
    today,
    until: "2027-02-28",
    stored,
    evidence,
  });
  return {
    plan,
    timeline: planTimeline(input),
    evidence: input.evidence,
    today: input.today,
  };
}

function limitsOf(context: ActionContext, dueOn: string) {
  const occurrence = occurrenceDueOn(context.timeline, day(dueOn));
  if (occurrence === null) {
    throw new Error(`No occurrence is due on ${dueOn}`);
  }
  return actionLimits(context, occurrence);
}

function spanText(span: DateSpan | null): string | null {
  return span === null
    ? null
    : `${formatCalendarDate(span.from)} to ${formatCalendarDate(span.to)}`;
}

function outcome(
  context: ActionContext,
  dueOn: string,
  action: OccurrenceAction,
): string {
  const result = applyAction(context, day(dueOn), action);
  if (!result.ok) {
    return `refused: ${result.issues.map((issue) => formatIssuePath(issue.path)).join(", ")}`;
  }
  return result.value.kind === "remove"
    ? `removed ${formatCalendarDate(result.value.dueOn)}`
    : `${told(result.value.occurrence)} by ${result.value.occurrence.resolvedBy ?? "nobody"}`;
}

function saved(
  context: ActionContext,
  dueOn: string,
  action: OccurrenceAction,
): PlanOccurrence {
  const result = applyAction(context, day(dueOn), action);
  if (!result.ok || result.value.kind !== "save") {
    throw new Error(`Nothing was saved for ${dueOn}`);
  }
  return result.value.occurrence;
}

function doneOn(date: string): OccurrenceAction {
  return { kind: "done", doneOn: day(date) };
}

function postponeTo(date: string): OccurrenceAction {
  return { kind: "postpone", to: day(date) };
}

describe("marking an occurrence of a fixed day done", () => {
  it("is not offered ahead of time, only on the day", () => {
    const stored: readonly StoredSample[] = [
      { dueOn: "2026-12-01", state: "done", doneOn: "2026-12-01" },
    ];
    const before = contextOf(GYM, "2026-12-02", stored);
    const onTheDay = contextOf(GYM, "2026-12-08", stored);

    expect(limitsOf(before, "2026-12-08").actions).toEqual([
      "decline",
      "postpone",
    ]);
    expect(limitsOf(before, "2026-12-08").doneWithin).toBeNull();
    expect(outcome(before, "2026-12-08", doneOn("2026-12-02"))).toBe(
      "refused: action",
    );
    expect(spanText(limitsOf(onTheDay, "2026-12-08").doneWithin)).toBe(
      "2026-12-08 to 2026-12-08",
    );
    expect(outcome(onTheDay, "2026-12-08", doneOn("2026-12-08"))).toBe(
      "2026-12-08 done on 2026-12-08 by manual",
    );
    expect(outcome(onTheDay, "2026-12-08", doneOn("2026-12-07"))).toBe(
      "refused: doneOn",
    );
    expect(limitsOf(onTheDay, "2026-12-15").actions).not.toContain("done");
  });

  it("is offered on the very first day of a plan, and not before it", () => {
    const startsNextWeek = { ...TIDY, activeFrom: day("2026-12-08") };

    expect(
      limitsOf(contextOf(startsNextWeek, "2026-12-02"), "2026-12-08")
        .doneWithin,
    ).toBeNull();
    expect(
      spanText(
        limitsOf(contextOf(startsNextWeek, "2026-12-08"), "2026-12-08")
          .doneWithin,
      ),
    ).toBe("2026-12-08 to 2026-12-08");
  });

  it("is offered once the occurrence was postponed to today", () => {
    const context = contextOf(GYM, "2026-12-02", [
      { dueOn: "2026-12-01", state: "done", doneOn: "2026-12-01" },
      {
        dueOn: "2026-12-08",
        state: "postponed",
        plannedOn: "2026-12-02",
        windowStart: "2026-12-02",
      },
    ]);

    expect(spanText(limitsOf(context, "2026-12-08").doneWithin)).toBe(
      "2026-12-02 to 2026-12-02",
    );
    expect(outcome(context, "2026-12-08", doneOn("2026-12-02"))).toBe(
      "2026-12-08 done on 2026-12-02 by manual",
    );
  });

  it("stays offered from its own day up to today for an occurrence postponed to a later day", () => {
    const stored: readonly StoredSample[] = [
      { dueOn: "2026-12-01", state: "done", doneOn: "2026-12-01" },
      { dueOn: "2026-12-08", state: "postponed", plannedOn: "2026-12-10" },
    ];
    const onItsDay = contextOf(GYM, "2026-12-08", stored);
    const theDayAfter = contextOf(GYM, "2026-12-09", stored);

    expect(spanText(limitsOf(onItsDay, "2026-12-08").doneWithin)).toBe(
      "2026-12-08 to 2026-12-08",
    );
    expect(spanText(limitsOf(theDayAfter, "2026-12-08").doneWithin)).toBe(
      "2026-12-08 to 2026-12-09",
    );
    expect(outcome(theDayAfter, "2026-12-08", doneOn("2026-12-09"))).toBe(
      "2026-12-08 done on 2026-12-09 by manual",
    );
    expect(outcome(theDayAfter, "2026-12-08", doneOn("2026-12-10"))).toBe(
      "refused: doneOn",
    );
  });

  it("corrects a miss with a day of its own window", () => {
    const context = contextOf(TIDY, "2026-12-08", [
      { dueOn: "2026-12-01", state: "missed", resolvedBy: "automatic" },
    ]);
    expect(spanText(limitsOf(context, "2026-12-01").doneWithin)).toBe(
      "2026-12-01 to 2026-12-01",
    );
    expect(outcome(context, "2026-12-01", doneOn("2026-12-01"))).toBe(
      "2026-12-01 done on 2026-12-01 by manual",
    );
    expect(outcome(context, "2026-12-01", doneOn("2026-12-02"))).toBe(
      "refused: doneOn",
    );
  });

  it("corrects the miss of a postponed occurrence with a day up to its new day", () => {
    const context = contextOf(GYM, "2026-12-08", [
      {
        dueOn: "2026-12-01",
        state: "missed",
        plannedOn: "2026-12-03",
        windowStart: "2026-12-01",
      },
    ]);
    expect(spanText(limitsOf(context, "2026-12-01").doneWithin)).toBe(
      "2026-12-01 to 2026-12-03",
    );
    expect(outcome(context, "2026-12-01", doneOn("2026-12-03"))).toBe(
      "2026-12-01 done on 2026-12-03 by manual",
    );
    expect(outcome(context, "2026-12-01", doneOn("2026-12-04"))).toBe(
      "refused: doneOn",
    );
  });

  it("is not offered again once it is done", () => {
    const context = contextOf(GYM, "2026-12-03", [
      { dueOn: "2026-12-01", state: "done", doneOn: "2026-12-01" },
    ]);
    expect(limitsOf(context, "2026-12-01").doneWithin).toBeNull();
    expect(outcome(context, "2026-12-01", doneOn("2026-12-01"))).toBe(
      "refused: action",
    );
  });
});

describe("marking a time of a frequency done", () => {
  it("is offered for the first open time only, for any day from the start of its period to today", () => {
    const context = contextOf(TIDY_THREE_TIMES, "2026-12-03");

    expect(nextOpenOccurrence(context.timeline)?.dueOn).toEqual(
      day("2026-11-30"),
    );
    expect(limitsOf(context, "2026-11-30").actions).toEqual([
      "done",
      "decline",
    ]);
    expect(spanText(limitsOf(context, "2026-11-30").doneWithin)).toBe(
      "2026-11-30 to 2026-12-03",
    );
    expect(limitsOf(context, "2026-12-01").actions).toEqual(["decline"]);
    expect(limitsOf(context, "2026-12-01").doneWithin).toBeNull();
    expect(limitsOf(context, "2026-12-02").doneWithin).toBeNull();
    expect(outcome(context, "2026-11-30", doneOn("2026-12-02"))).toBe(
      "2026-11-30 done on 2026-12-02 by manual",
    );
    expect(outcome(context, "2026-11-30", doneOn("2026-11-30"))).toBe(
      "2026-11-30 done on 2026-11-30 by manual",
    );
    expect(outcome(context, "2026-11-30", doneOn("2026-12-04"))).toBe(
      "refused: doneOn",
    );
    expect(outcome(context, "2026-11-30", doneOn("2026-11-29"))).toBe(
      "refused: doneOn",
    );
    expect(outcome(context, "2026-12-01", doneOn("2026-12-02"))).toBe(
      "refused: action",
    );
  });

  it("keeps the period, the key and the last day of the period of the time it marks", () => {
    const time = saved(
      contextOf(TIDY_THREE_TIMES, "2026-12-03"),
      "2026-11-30",
      doneOn("2026-12-02"),
    );
    expect(time).toMatchObject({
      dueOn: day("2026-11-30"),
      plannedOn: day("2026-12-06"),
      state: "done",
      doneOn: day("2026-12-02"),
      declinedOn: null,
      resolvedBy: "manual",
      stored: true,
    });
    expect(windowOf(time)).toBe("2026-11-30 to 2026-12-06");
  });

  it("moves on to the next open time once the first one is settled", () => {
    const context = contextOf(TIDY_THREE_TIMES, "2026-12-03", [
      timeOfPeriod(...FIRST_WEEK, {
        dueOn: "2026-11-30",
        state: "done",
        doneOn: "2026-12-02",
      }),
    ]);

    expect(limitsOf(context, "2026-11-30").doneWithin).toBeNull();
    expect(spanText(limitsOf(context, "2026-12-01").doneWithin)).toBe(
      "2026-11-30 to 2026-12-03",
    );
    expect(limitsOf(context, "2026-12-02").doneWithin).toBeNull();
    expect(outcome(context, "2026-12-01", doneOn("2026-12-02"))).toBe(
      "2026-12-01 done on 2026-12-02 by manual",
    );
  });

  it("starts on the day the plan counts from in a first period cut short", () => {
    const context = contextOf(
      { ...TIDY_THREE_TIMES, activeFrom: day("2026-12-02") },
      "2026-12-04",
    );
    expect(spanText(limitsOf(context, "2026-12-02").doneWithin)).toBe(
      "2026-12-02 to 2026-12-04",
    );
    expect(outcome(context, "2026-12-02", doneOn("2026-12-01"))).toBe(
      "refused: doneOn",
    );
  });

  it("is not offered for the next period before it starts", () => {
    const allDone: readonly StoredSample[] = [
      "2026-11-30",
      "2026-12-01",
      "2026-12-02",
    ].map((date) =>
      timeOfPeriod(...FIRST_WEEK, { dueOn: date, state: "done", doneOn: date }),
    );
    const thisWeek = contextOf(TIDY_THREE_TIMES, "2026-12-03", allDone);
    const nextWeek = contextOf(TIDY_THREE_TIMES, "2026-12-07", allDone);

    expect(limitsOf(thisWeek, "2026-12-07").actions).toEqual(["decline"]);
    expect(limitsOf(thisWeek, "2026-12-07").doneWithin).toBeNull();
    expect(spanText(limitsOf(nextWeek, "2026-12-07").doneWithin)).toBe(
      "2026-12-07 to 2026-12-07",
    );
  });

  it("corrects a settled time with a day of its period up to today", () => {
    const declined: readonly StoredSample[] = [
      timeOfPeriod(...FIRST_WEEK, {
        dueOn: "2026-11-30",
        state: "declined",
        declinedOn: "2026-12-01",
      }),
    ];
    expect(
      spanText(
        limitsOf(
          contextOf(TIDY_THREE_TIMES, "2026-12-03", declined),
          "2026-11-30",
        ).doneWithin,
      ),
    ).toBe("2026-11-30 to 2026-12-03");
    expect(
      spanText(
        limitsOf(
          contextOf(TIDY_THREE_TIMES, "2026-12-09", declined),
          "2026-11-30",
        ).doneWithin,
      ),
    ).toBe("2026-11-30 to 2026-12-06");
  });

  it("corrects any time missed at the end of its period", () => {
    const context = contextOf(TIDY_THREE_TIMES, "2026-12-09");

    expect(toldAll(context.timeline).slice(0, 3)).toEqual([
      "2026-11-30 missed",
      "2026-12-01 missed",
      "2026-12-02 missed",
    ]);
    expect(spanText(limitsOf(context, "2026-11-30").doneWithin)).toBe(
      "2026-11-30 to 2026-12-06",
    );
    expect(spanText(limitsOf(context, "2026-12-02").doneWithin)).toBe(
      "2026-11-30 to 2026-12-06",
    );
    expect(outcome(context, "2026-12-01", doneOn("2026-12-05"))).toBe(
      "2026-12-01 done on 2026-12-05 by manual",
    );
    expect(outcome(context, "2026-12-01", doneOn("2026-12-07"))).toBe(
      "refused: doneOn",
    );
  });

  it("is not offered for a time validated by a session, which cannot be declined either", () => {
    const context = contextOf(GYM_THREE_TIMES, "2026-12-03", [], {
      sessionDays: onDays("2026-12-01"),
    });
    expect(toldAll(context.timeline).slice(0, 1)).toEqual([
      "2026-11-30 done on 2026-12-01",
    ]);
    expect(limitsOf(context, "2026-11-30").actions).toEqual([]);
    expect(spanText(limitsOf(context, "2026-12-01").doneWithin)).toBe(
      "2026-11-30 to 2026-12-03",
    );
  });
});

describe("counting the result of a period as reached", () => {
  it("is done by hand for a day from the start of the period to today", () => {
    const context = contextOf(READING, "2026-12-03");
    expect(spanText(limitsOf(context, "2026-12-06").doneWithin)).toBe(
      "2026-11-30 to 2026-12-03",
    );
    expect(outcome(context, "2026-12-06", doneOn("2026-12-02"))).toBe(
      "2026-12-06 done on 2026-12-02 by manual",
    );
    expect(outcome(context, "2026-12-06", doneOn("2026-12-04"))).toBe(
      "refused: doneOn",
    );
    expect(limitsOf(context, "2026-12-13").doneWithin).toBeNull();
  });
});

describe("an archived plan", () => {
  it("offers nothing on an occurrence of a fixed day", () => {
    const context = contextOf(
      { ...TIDY, archivedOn: day("2026-12-06") },
      "2026-12-08",
      [{ dueOn: "2026-12-01", state: "missed" }],
    );
    expect(limitsOf(context, "2026-12-01")).toEqual({
      actions: [],
      doneWithin: null,
      postponeWithin: null,
    });
    expect(outcome(context, "2026-12-01", doneOn("2026-12-01"))).toBe(
      "refused: action",
    );
  });

  it("offers nothing on a time nor on the result of a period", () => {
    const times = contextOf(
      { ...TIDY_THREE_TIMES, archivedOn: day("2026-12-09") },
      "2026-12-10",
    );
    const result = contextOf(
      { ...READING, archivedOn: day("2026-12-09") },
      "2026-12-10",
    );
    expect(limitsOf(times, "2026-11-30").actions).toEqual([]);
    expect(outcome(times, "2026-11-30", { kind: "decline" })).toBe(
      "refused: action",
    );
    expect(limitsOf(result, "2026-12-06").actions).toEqual([]);
  });
});

describe("declining an occurrence", () => {
  it("skips a coming occurrence of a plan on fixed days, even ahead of time", () => {
    const context = contextOf(GYM, "2026-12-02");
    expect(outcome(context, "2026-12-15", { kind: "decline" })).toBe(
      "2026-12-15 declined by manual",
    );
  });

  it("skips any open time of a frequency, not only the first one", () => {
    const context = contextOf(TIDY_THREE_TIMES, "2026-12-03");
    expect(outcome(context, "2026-11-30", { kind: "decline" })).toBe(
      "2026-11-30 declined by manual",
    );
    expect(outcome(context, "2026-12-02", { kind: "decline" })).toBe(
      "2026-12-02 declined by manual",
    );
    expect(outcome(context, "2026-12-08", { kind: "decline" })).toBe(
      "2026-12-08 declined by manual",
    );
  });

  it("skips the result of a period", () => {
    const context = contextOf(READING, "2026-12-03");
    expect(outcome(context, "2026-12-06", { kind: "decline" })).toBe(
      "2026-12-06 declined by manual",
    );
  });

  it("corrects a done or a miss, and has nothing to do on a decline", () => {
    const context = contextOf(GYM, "2026-12-10", [
      { dueOn: "2026-12-01", state: "done", doneOn: "2026-12-01" },
      { dueOn: "2026-12-08", state: "declined" },
    ]);
    expect(outcome(context, "2026-12-01", { kind: "decline" })).toBe(
      "2026-12-01 declined by manual",
    );
    expect(limitsOf(context, "2026-12-08").actions).not.toContain("decline");
    expect(outcome(context, "2026-12-08", { kind: "decline" })).toBe(
      "refused: action",
    );
  });

  it("corrects a time done or missed, and has nothing to do on a declined time", () => {
    const context = contextOf(TIDY_THREE_TIMES, "2026-12-08", [
      timeOfPeriod(...FIRST_WEEK, {
        dueOn: "2026-11-30",
        state: "done",
        doneOn: "2026-12-02",
      }),
      timeOfPeriod(...FIRST_WEEK, {
        dueOn: "2026-12-01",
        state: "declined",
        declinedOn: "2026-12-03",
      }),
    ]);
    expect(outcome(context, "2026-11-30", { kind: "decline" })).toBe(
      "2026-11-30 declined by manual",
    );
    expect(limitsOf(context, "2026-12-01").actions).not.toContain("decline");
    expect(outcome(context, "2026-12-02", { kind: "decline" })).toBe(
      "2026-12-02 declined by manual",
    );
  });
});

describe("the day an occurrence was declined", () => {
  it("is the day of the decline, whatever the date of the occurrence", () => {
    const ahead = saved(contextOf(GYM, "2026-12-02"), "2026-12-15", {
      kind: "decline",
    });
    const afterAMiss = saved(contextOf(GYM, "2026-12-07"), "2026-12-01", {
      kind: "decline",
    });

    expect(ahead).toMatchObject({
      state: "declined",
      plannedOn: day("2026-12-15"),
      declinedOn: day("2026-12-02"),
      doneOn: null,
    });
    expect(afterAMiss).toMatchObject({
      state: "declined",
      plannedOn: day("2026-12-01"),
      declinedOn: day("2026-12-07"),
    });
  });

  it("is recorded on a time, which stays in its period", () => {
    const time = saved(
      contextOf(TIDY_THREE_TIMES, "2026-12-03"),
      "2026-12-01",
      {
        kind: "decline",
      },
    );
    expect(time).toMatchObject({
      state: "declined",
      dueOn: day("2026-12-01"),
      plannedOn: day("2026-12-06"),
      declinedOn: day("2026-12-03"),
      doneOn: null,
      resolvedBy: "manual",
      stored: true,
    });
    expect(windowOf(time)).toBe("2026-11-30 to 2026-12-06");
  });

  it("is forgotten when the occurrence is marked done, not done or handed back to the data", () => {
    const declined = [
      {
        dueOn: "2026-12-01",
        state: "declined",
        declinedOn: "2026-12-01",
      },
    ] as const;
    const sessions = { sessionDays: onDays("2026-12-01") };

    expect(
      saved(
        contextOf(GYM, "2026-12-03", declined),
        "2026-12-01",
        doneOn("2026-12-01"),
      ),
    ).toMatchObject({ state: "done", declinedOn: null });
    expect(
      saved(contextOf(GYM, "2026-12-03", declined), "2026-12-01", {
        kind: "miss",
      }),
    ).toMatchObject({ state: "missed", declinedOn: null });
    expect(
      saved(contextOf(GYM, "2026-12-03", declined, sessions), "2026-12-01", {
        kind: "reset",
      }),
    ).toMatchObject({
      state: "done",
      resolvedBy: "automatic",
      declinedOn: null,
    });
  });

  it("is forgotten when a declined time is marked done", () => {
    const context = contextOf(TIDY_THREE_TIMES, "2026-12-04", [
      timeOfPeriod(...FIRST_WEEK, {
        dueOn: "2026-11-30",
        state: "declined",
        declinedOn: "2026-12-01",
      }),
    ]);
    expect(saved(context, "2026-11-30", doneOn("2026-12-03"))).toMatchObject({
      state: "done",
      doneOn: day("2026-12-03"),
      declinedOn: null,
    });
  });

  it("is kept by an occurrence that was stored before the day was recorded", () => {
    const context = contextOf(GYM, "2026-12-03", [
      { dueOn: "2026-12-01", state: "declined" },
    ]);

    expect(
      occurrenceDueOn(context.timeline, day("2026-12-01"))?.declinedOn,
    ).toBeNull();
    expect(limitsOf(context, "2026-12-01").actions).toContain("reset");
  });
});

describe("postponing an occurrence", () => {
  it("moves it to a day from today to the eve of the next fixed day", () => {
    const context = contextOf(GYM, "2026-12-01");
    expect(spanText(limitsOf(context, "2026-12-01").postponeWithin)).toBe(
      "2026-12-01 to 2026-12-07",
    );
    const occurrence = saved(context, "2026-12-01", postponeTo("2026-12-03"));
    expect(told(occurrence)).toBe("2026-12-01 postponed");
    expect(formatCalendarDate(occurrence.plannedOn)).toBe("2026-12-03");
    expect(windowOf(occurrence)).toBe("2026-12-01 to 2026-12-03");
    expect(occurrence.resolvedBy).toBe("manual");
    expect(occurrence.stored).toBe(true);
  });

  it("refuses the day it is already on, a past day and the day of the next occurrence", () => {
    const context = contextOf(GYM, "2026-12-01");
    const to = (date: string) =>
      outcome(context, "2026-12-01", postponeTo(date));
    expect(to("2026-12-01")).toBe("refused: to");
    expect(to("2026-11-30")).toBe("refused: to");
    expect(to("2026-12-08")).toBe("refused: to");
    expect(to("2026-12-07")).toBe("2026-12-01 postponed by manual");
  });

  it("can be done again within the same limit", () => {
    const context = contextOf(GYM, "2026-12-02", [
      {
        dueOn: "2026-12-01",
        state: "postponed",
        plannedOn: "2026-12-03",
        windowStart: "2026-12-01",
      },
    ]);
    expect(spanText(limitsOf(context, "2026-12-01").postponeWithin)).toBe(
      "2026-12-02 to 2026-12-07",
    );
    expect(outcome(context, "2026-12-01", postponeTo("2026-12-05"))).toBe(
      "2026-12-01 postponed by manual",
    );
    expect(outcome(context, "2026-12-01", postponeTo("2026-12-03"))).toBe(
      "refused: to",
    );
  });

  it("reaches the eve of the next fixed day of a plan that comes back every 2 weeks", () => {
    const context = contextOf(GYM_EVERY_TWO_WEEKS, "2026-12-01");
    expect(spanText(limitsOf(context, "2026-12-01").postponeWithin)).toBe(
      "2026-12-01 to 2026-12-14",
    );
    expect(outcome(context, "2026-12-01", postponeTo("2026-12-10"))).toBe(
      "2026-12-01 postponed by manual",
    );
    expect(outcome(context, "2026-12-01", postponeTo("2026-12-14"))).toBe(
      "2026-12-01 postponed by manual",
    );
    expect(outcome(context, "2026-12-01", postponeTo("2026-12-15"))).toBe(
      "refused: to",
    );
    expect(spanText(limitsOf(context, "2026-12-15").postponeWithin)).toBe(
      "2026-12-01 to 2026-12-28",
    );
  });

  it("stops at the eve of the nearest chosen weekday when several are chosen", () => {
    const context = contextOf(
      samplePlan({ category: "gym", rhythm: onWeekdays([2, 5]) }),
      "2026-12-01",
    );
    expect(spanText(limitsOf(context, "2026-12-01").postponeWithin)).toBe(
      "2026-12-01 to 2026-12-03",
    );
    expect(spanText(limitsOf(context, "2026-12-04").postponeWithin)).toBe(
      "2026-12-01 to 2026-12-07",
    );
  });

  it("brings a coming occurrence forward, to today at the earliest", () => {
    const context = contextOf(GYM, "2026-12-02", [
      { dueOn: "2026-12-01", state: "done", doneOn: "2026-12-01" },
    ]);
    expect(spanText(limitsOf(context, "2026-12-08").postponeWithin)).toBe(
      "2026-12-02 to 2026-12-14",
    );
    const occurrence = saved(context, "2026-12-08", postponeTo("2026-12-04"));
    expect(told(occurrence)).toBe("2026-12-08 postponed");
    expect(formatCalendarDate(occurrence.plannedOn)).toBe("2026-12-04");
    expect(windowOf(occurrence)).toBe("2026-12-04 to 2026-12-04");
    expect(outcome(context, "2026-12-08", postponeTo("2026-12-01"))).toBe(
      "refused: to",
    );
  });

  it("is not offered when the only day left is the one it is on", () => {
    const context = contextOf(
      samplePlan({ category: "gym", rhythm: onWeekdays([2, 3]) }),
      "2026-12-01",
    );
    expect(limitsOf(context, "2026-12-01").postponeWithin).toBeNull();
    expect(limitsOf(context, "2026-12-01").actions).toEqual([
      "done",
      "decline",
    ]);
    expect(outcome(context, "2026-12-01", postponeTo("2026-12-02"))).toBe(
      "refused: action",
    );
  });

  it("never moves an occurrence past the last day of the plan", () => {
    const untilTheNinth: Plan = samplePlan({
      category: "gym",
      rhythm: onWeekdays([2], { endsOn: day("2026-12-09") }),
    });
    const context = contextOf(untilTheNinth, "2026-12-08");

    expect(spanText(limitsOf(context, "2026-12-08").postponeWithin)).toBe(
      "2026-12-08 to 2026-12-09",
    );
    expect(
      outcome(context, "2026-12-08", {
        kind: "postpone",
        to: day("2026-12-12"),
      }),
    ).toBe("refused: to");
  });

  it("is never offered for a time of a frequency", () => {
    const context = contextOf(TIDY_THREE_TIMES, "2026-12-03");
    expect(limitsOf(context, "2026-11-30").postponeWithin).toBeNull();
    expect(limitsOf(context, "2026-12-01").postponeWithin).toBeNull();
    expect(limitsOf(context, "2026-12-08").actions).not.toContain("postpone");
    expect(outcome(context, "2026-11-30", postponeTo("2026-12-04"))).toBe(
      "refused: action",
    );
  });

  it("is not offered for the result of a period nor for a settled occurrence", () => {
    const reading = contextOf(READING, "2026-12-03");
    expect(limitsOf(reading, "2026-12-06").actions).toEqual([
      "done",
      "decline",
    ]);
    expect(limitsOf(reading, "2026-12-06").postponeWithin).toBeNull();
    const settled = contextOf(GYM, "2026-12-03", [
      { dueOn: "2026-12-01", state: "missed" },
    ]);
    expect(limitsOf(settled, "2026-12-01").actions).not.toContain("postpone");
  });
});

describe("correcting an automatic state", () => {
  it("turns a done into a miss once its window has passed", () => {
    const context = contextOf(
      GYM,
      "2026-12-03",
      [
        {
          dueOn: "2026-12-01",
          state: "done",
          doneOn: "2026-12-01",
          resolvedBy: "automatic",
        },
      ],
      { sessionDays: onDays("2026-12-01") },
    );
    expect(limitsOf(context, "2026-12-01").actions).toEqual([
      "decline",
      "miss",
    ]);
    expect(outcome(context, "2026-12-01", { kind: "miss" })).toBe(
      "2026-12-01 missed by manual",
    );
  });

  it("hands a manual state back to the data", () => {
    const sessions = { sessionDays: onDays("2026-12-01") };
    const declined = [{ dueOn: "2026-12-01", state: "declined" }] as const;
    expect(
      outcome(contextOf(GYM, "2026-12-03", declined, sessions), "2026-12-01", {
        kind: "reset",
      }),
    ).toBe("2026-12-01 done on 2026-12-01 by automatic");
    expect(
      outcome(contextOf(GYM, "2026-12-03", declined), "2026-12-01", {
        kind: "reset",
      }),
    ).toBe("2026-12-01 missed by automatic");
    expect(
      outcome(contextOf(GYM, "2026-12-01", declined), "2026-12-01", {
        kind: "reset",
      }),
    ).toBe("removed 2026-12-01");
  });

  it("puts a postponed occurrence back on its day", () => {
    const context = contextOf(GYM, "2026-12-01", [
      {
        dueOn: "2026-12-01",
        state: "postponed",
        plannedOn: "2026-12-03",
        windowStart: "2026-12-01",
      },
    ]);
    expect(outcome(context, "2026-12-01", { kind: "reset" })).toBe(
      "removed 2026-12-01",
    );
  });

  it("recounts the result of a period from the pages when it is handed back", () => {
    const context = contextOf(
      READING,
      "2026-12-08",
      [
        {
          dueOn: "2026-12-06",
          state: "declined",
          windowStart: "2026-11-30",
        },
      ],
      { pages: amountsOn({ "2026-12-02": 120 }) },
    );
    expect(saved(context, "2026-12-06", { kind: "reset" })).toMatchObject({
      state: "done",
      doneOn: day("2026-12-02"),
      amount: 120,
      resolvedBy: "automatic",
    });
  });

  it("removes the row of a time changed by hand, which is counted again from the data", () => {
    const declined: readonly StoredSample[] = [
      timeOfPeriod(...FIRST_WEEK, {
        dueOn: "2026-11-30",
        state: "declined",
        declinedOn: "2026-12-02",
      }),
    ];
    const sessions = { sessionDays: onDays("2026-12-01") };
    const context = contextOf(
      GYM_THREE_TIMES,
      "2026-12-03",
      declined,
      sessions,
    );

    expect(toldAll(context.timeline).slice(0, 3)).toEqual([
      "2026-11-30 declined",
      "2026-12-01 done on 2026-12-01",
      "2026-12-02 planned",
    ]);
    expect(limitsOf(context, "2026-11-30").actions).toEqual(["done", "reset"]);
    expect(outcome(context, "2026-11-30", { kind: "reset" })).toBe(
      "removed 2026-11-30",
    );
    expect(
      toldAll(
        contextOf(GYM_THREE_TIMES, "2026-12-03", [], sessions).timeline,
      ).slice(0, 3),
    ).toEqual([
      "2026-11-30 done on 2026-12-01",
      "2026-12-01 planned",
      "2026-12-02 planned",
    ]);
  });

  it("removes the row of a time marked done by hand as well", () => {
    const context = contextOf(TIDY_THREE_TIMES, "2026-12-03", [
      timeOfPeriod(...FIRST_WEEK, {
        dueOn: "2026-11-30",
        state: "done",
        doneOn: "2026-12-02",
      }),
    ]);
    expect(limitsOf(context, "2026-11-30").actions).toEqual([
      "decline",
      "reset",
    ]);
    expect(outcome(context, "2026-11-30", { kind: "reset" })).toBe(
      "removed 2026-11-30",
    );
  });

  it("sets a time marked done by hand as not done once its period has ended", () => {
    const stored: readonly StoredSample[] = [
      timeOfPeriod(...FIRST_WEEK, {
        dueOn: "2026-11-30",
        state: "done",
        doneOn: "2026-12-02",
      }),
    ];
    const whileItRuns = contextOf(TIDY_THREE_TIMES, "2026-12-06", stored);
    const onceEnded = contextOf(TIDY_THREE_TIMES, "2026-12-07", stored);

    expect(limitsOf(whileItRuns, "2026-11-30").actions).not.toContain("miss");
    expect(limitsOf(onceEnded, "2026-11-30").actions).toEqual([
      "decline",
      "miss",
      "reset",
    ]);
    expect(outcome(onceEnded, "2026-11-30", { kind: "miss" })).toBe(
      "2026-11-30 missed by manual",
    );
  });

  it("keeps a session from validating another time once its time was set as not done", () => {
    const sessions = { sessionDays: onDays("2026-12-01") };
    const ended = contextOf(GYM_THREE_TIMES, "2026-12-08", [], sessions);
    expect(toldAll(ended.timeline).slice(0, 3)).toEqual([
      "2026-11-30 done on 2026-12-01",
      "2026-12-01 missed",
      "2026-12-02 missed",
    ]);
    expect(limitsOf(ended, "2026-11-30").actions).toEqual(["miss"]);

    const corrected = contextOf(
      GYM_THREE_TIMES,
      "2026-12-08",
      [
        timeOfPeriod(...FIRST_WEEK, {
          dueOn: "2026-11-30",
          state: "missed",
          resolvedBy: "manual",
        }),
      ],
      sessions,
    );
    expect(toldAll(corrected.timeline).slice(0, 3)).toEqual([
      "2026-11-30 missed",
      "2026-12-01 missed",
      "2026-12-02 missed",
    ]);
  });

  it("refuses a date that is not an occurrence of the plan", () => {
    expect(
      outcome(contextOf(GYM, "2026-12-01"), "2026-12-02", { kind: "decline" }),
    ).toBe("refused: dueOn");
    expect(
      outcome(contextOf(TIDY_THREE_TIMES, "2026-12-01"), "2026-12-05", {
        kind: "decline",
      }),
    ).toBe("refused: dueOn");
  });

  it("offers nothing to hand back on an automatic state", () => {
    const context = contextOf(TIDY, "2026-12-06", [
      { dueOn: "2026-12-01", state: "missed", resolvedBy: "automatic" },
    ]);
    expect(limitsOf(context, "2026-12-01").actions).toEqual([
      "done",
      "decline",
    ]);
  });
});
