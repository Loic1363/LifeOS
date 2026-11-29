import { describe, expect, it } from "vitest";
import {
  FIRST_OF_THE_MONTH,
  HUNDRED_PAGES_A_WEEK,
  type StoredSample,
  TUESDAY_EVENING,
  amountsOn,
  day,
  onDays,
  samplePlan,
  timelineInput,
  told,
} from "../../../test/plan-samples.js";
import { formatCalendarDate } from "../calendar/calendar-date.js";
import { formatIssuePath } from "../validation/issue.js";
import {
  type ActionContext,
  type OccurrenceAction,
  actionLimits,
  applyAction,
} from "./occurrence-actions.js";
import { occurrenceDueOn } from "./occurrence.js";
import type { Plan } from "./plan.js";
import type { PlanEvidence } from "./plan-evidence.js";
import { planTimeline } from "./plan-timeline.js";
import type { DateSpan } from "./rhythm-dates.js";

const TIDY: Plan = samplePlan();
const GYM: Plan = samplePlan({ category: "gym", rhythm: TUESDAY_EVENING });
const READING: Plan = samplePlan({
  category: "reading",
  rhythm: HUNDRED_PAGES_A_WEEK,
  activeFrom: day("2026-11-30"),
});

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

describe("marking an occurrence done", () => {
  it("is offered from the first day of the tolerance, for a plan every N days", () => {
    const stored: readonly StoredSample[] = [
      { dueOn: "2026-12-01", state: "done", doneOn: "2026-12-03" },
    ];
    const tooEarly = contextOf(TIDY, "2026-12-09", stored);
    const aLittleEarly = contextOf(TIDY, "2026-12-10", stored);

    expect(limitsOf(tooEarly, "2026-12-13").actions).not.toContain("done");
    expect(limitsOf(tooEarly, "2026-12-13").doneWithin).toBeNull();
    expect(
      outcome(tooEarly, "2026-12-13", {
        kind: "done",
        doneOn: day("2026-12-09"),
      }),
    ).toBe("refused: action");
    expect(spanText(limitsOf(aLittleEarly, "2026-12-13").doneWithin)).toBe(
      "2026-12-10 to 2026-12-10",
    );
    expect(
      outcome(aLittleEarly, "2026-12-13", {
        kind: "done",
        doneOn: day("2026-12-10"),
      }),
    ).toBe("2026-12-13 done on 2026-12-10 by manual");
  });

  it("is offered on its own day and after it, for a day of its tolerance up to today", () => {
    const stored: readonly StoredSample[] = [
      { dueOn: "2026-12-01", state: "done", doneOn: "2026-12-03" },
    ];
    const onTheDay = contextOf(TIDY, "2026-12-13", stored);
    const late = contextOf(TIDY, "2026-12-15", stored);

    expect(spanText(limitsOf(onTheDay, "2026-12-13").doneWithin)).toBe(
      "2026-12-10 to 2026-12-13",
    );
    expect(spanText(limitsOf(late, "2026-12-13").doneWithin)).toBe(
      "2026-12-10 to 2026-12-15",
    );
    expect(
      outcome(late, "2026-12-13", {
        kind: "done",
        doneOn: day("2026-12-14"),
      }),
    ).toBe("2026-12-13 done on 2026-12-14 by manual");
    expect(
      outcome(late, "2026-12-13", {
        kind: "done",
        doneOn: day("2026-12-16"),
      }),
    ).toBe("refused: doneOn");
    expect(
      outcome(late, "2026-12-13", {
        kind: "done",
        doneOn: day("2026-12-09"),
      }),
    ).toBe("refused: doneOn");
  });

  it("never reaches back into the occurrence before", () => {
    const context = contextOf(TIDY, "2026-12-15", [
      { dueOn: "2026-12-01", state: "done", doneOn: "2026-12-11" },
    ]);

    expect(spanText(limitsOf(context, "2026-12-21").doneWithin)).toBeNull();
    expect(
      spanText(
        limitsOf(
          contextOf(TIDY, "2026-12-18", [
            { dueOn: "2026-12-01", state: "done", doneOn: "2026-12-11" },
          ]),
          "2026-12-21",
        ).doneWithin,
      ),
    ).toBe("2026-12-18 to 2026-12-18");
  });

  it("is offered within the tolerance of a day of the month", () => {
    const sheets = samplePlan({
      rhythm: FIRST_OF_THE_MONTH,
      activeFrom: day("2026-11-01"),
    });
    const stored: readonly StoredSample[] = [
      { dueOn: "2026-11-01", state: "done", doneOn: "2026-11-01" },
    ];

    expect(
      limitsOf(contextOf(sheets, "2026-11-27", stored), "2026-12-01").actions,
    ).not.toContain("done");
    expect(
      spanText(
        limitsOf(contextOf(sheets, "2026-11-28", stored), "2026-12-01")
          .doneWithin,
      ),
    ).toBe("2026-11-28 to 2026-11-28");
  });

  it("is not offered ahead of time for a plan on fixed days, only on the day", () => {
    const stored: readonly StoredSample[] = [
      { dueOn: "2026-12-01", state: "done", doneOn: "2026-12-01" },
    ];
    const before = contextOf(GYM, "2026-12-02", stored);
    const onTheDay = contextOf(GYM, "2026-12-08", stored);

    expect(limitsOf(before, "2026-12-08").actions).toEqual([
      "decline",
      "postpone",
    ]);
    expect(
      outcome(before, "2026-12-08", {
        kind: "done",
        doneOn: day("2026-12-02"),
      }),
    ).toBe("refused: action");
    expect(spanText(limitsOf(onTheDay, "2026-12-08").doneWithin)).toBe(
      "2026-12-08 to 2026-12-08",
    );
    expect(limitsOf(onTheDay, "2026-12-15").actions).not.toContain("done");
  });

  it("is offered for a fixed day once it was postponed to today", () => {
    const context = contextOf(GYM, "2026-12-02", [
      { dueOn: "2026-12-01", state: "done", doneOn: "2026-12-01" },
      { dueOn: "2026-12-08", state: "postponed", plannedOn: "2026-12-02" },
    ]);

    expect(spanText(limitsOf(context, "2026-12-08").doneWithin)).toBe(
      "2026-12-02 to 2026-12-02",
    );
    expect(
      outcome(context, "2026-12-08", {
        kind: "done",
        doneOn: day("2026-12-02"),
      }),
    ).toBe("2026-12-08 done on 2026-12-02 by manual");
  });

  it("stays offered on its own day for an occurrence postponed to a later day", () => {
    const context = contextOf(GYM, "2026-12-08", [
      { dueOn: "2026-12-01", state: "done", doneOn: "2026-12-01" },
      { dueOn: "2026-12-08", state: "postponed", plannedOn: "2026-12-10" },
    ]);

    expect(spanText(limitsOf(context, "2026-12-08").doneWithin)).toBe(
      "2026-12-08 to 2026-12-08",
    );
  });

  it("corrects a miss with a day of its own window", () => {
    const context = contextOf(TIDY, "2026-12-08", [
      {
        dueOn: "2026-12-01",
        state: "missed",
        windowEnd: "2026-12-04",
        resolvedBy: "automatic",
      },
    ]);
    expect(spanText(limitsOf(context, "2026-12-01").doneWithin)).toBe(
      "2026-12-01 to 2026-12-04",
    );
    expect(
      outcome(context, "2026-12-01", {
        kind: "done",
        doneOn: day("2026-12-04"),
      }),
    ).toBe("2026-12-01 done on 2026-12-04 by manual");
    expect(
      outcome(context, "2026-12-01", {
        kind: "done",
        doneOn: day("2026-12-06"),
      }),
    ).toBe("refused: doneOn");
  });

  it("is offered at once when overdue: the one before was missed, whatever the tolerance", () => {
    const context = contextOf(TIDY, "2026-12-06", [
      {
        dueOn: "2026-12-01",
        state: "missed",
        windowEnd: "2026-12-04",
        resolvedBy: "automatic",
      },
    ]);
    expect(spanText(limitsOf(context, "2026-12-11").doneWithin)).toBe(
      "2026-12-05 to 2026-12-06",
    );
    expect(
      outcome(context, "2026-12-11", {
        kind: "done",
        doneOn: day("2026-12-06"),
      }),
    ).toBe("2026-12-11 done on 2026-12-06 by manual");
  });

  it("counts a period goal as reached by hand", () => {
    const context = contextOf(READING, "2026-12-03");
    expect(spanText(limitsOf(context, "2026-12-06").doneWithin)).toBe(
      "2026-11-30 to 2026-12-03",
    );
  });

  it("is not offered when the plan is archived", () => {
    const context = contextOf(
      { ...TIDY, archivedOn: day("2026-12-06") },
      "2026-12-08",
      [{ dueOn: "2026-12-01", state: "missed", windowEnd: "2026-12-04" }],
    );
    expect(limitsOf(context, "2026-12-01").actions).toEqual([]);
  });
});

describe("declining an occurrence", () => {
  it("skips a coming occurrence of a plan on fixed days, even ahead of time", () => {
    const context = contextOf(GYM, "2026-12-02");
    expect(outcome(context, "2026-12-15", { kind: "decline" })).toBe(
      "2026-12-15 declined by manual",
    );
  });

  it("skips only the next occurrence of a plan every N days", () => {
    const context = contextOf(TIDY, "2026-12-02");
    expect(outcome(context, "2026-12-01", { kind: "decline" })).toBe(
      "2026-12-01 declined by manual",
    );
    expect(outcome(context, "2026-12-11", { kind: "decline" })).toBe(
      "refused: action",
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
  });
});

describe("the day an occurrence was declined", () => {
  function saved(
    context: ActionContext,
    dueOn: string,
    action: OccurrenceAction,
  ) {
    const result = applyAction(context, day(dueOn), action);
    if (!result.ok || result.value.kind !== "save") {
      throw new Error(`Nothing was saved for ${dueOn}`);
    }
    return result.value.occurrence;
  }

  it("is the day of the decline, whatever the date of the occurrence", () => {
    const ahead = saved(contextOf(GYM, "2026-12-02"), "2026-12-15", {
      kind: "decline",
    });
    const overdue = saved(contextOf(TIDY, "2026-12-07"), "2026-12-11", {
      kind: "decline",
    });

    expect(ahead).toMatchObject({
      state: "declined",
      plannedOn: day("2026-12-15"),
      declinedOn: day("2026-12-02"),
      doneOn: null,
    });
    expect(overdue).toMatchObject({
      state: "declined",
      plannedOn: day("2026-12-11"),
      declinedOn: day("2026-12-07"),
    });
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
      saved(contextOf(GYM, "2026-12-03", declined), "2026-12-01", {
        kind: "done",
        doneOn: day("2026-12-01"),
      }),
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
  it("moves it to a day from today to the eve of the next occurrence", () => {
    const context = contextOf(GYM, "2026-12-01");
    expect(spanText(limitsOf(context, "2026-12-01").postponeWithin)).toBe(
      "2026-12-01 to 2026-12-07",
    );
    const result = applyAction(context, day("2026-12-01"), {
      kind: "postpone",
      to: day("2026-12-03"),
    });
    expect(result.ok && result.value.kind === "save").toBe(true);
    if (result.ok && result.value.kind === "save") {
      const { occurrence } = result.value;
      expect(told(occurrence)).toBe("2026-12-01 postponed");
      expect(formatCalendarDate(occurrence.plannedOn)).toBe("2026-12-03");
      expect(formatCalendarDate(occurrence.windowEnd)).toBe("2026-12-03");
      expect(formatCalendarDate(occurrence.windowStart)).toBe("2026-12-01");
    }
  });

  it("refuses the day it is already on, a past day and the day of the next occurrence", () => {
    const context = contextOf(GYM, "2026-12-01");
    const to = (date: string) =>
      outcome(context, "2026-12-01", { kind: "postpone", to: day(date) });
    expect(to("2026-12-01")).toBe("refused: to");
    expect(to("2026-11-30")).toBe("refused: to");
    expect(to("2026-12-08")).toBe("refused: to");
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
    expect(
      outcome(context, "2026-12-01", {
        kind: "postpone",
        to: day("2026-12-05"),
      }),
    ).toBe("2026-12-01 postponed by manual");
  });

  it("counts the limit of a plan every N days from the due date", () => {
    const context = contextOf(TIDY, "2026-12-02");
    expect(spanText(limitsOf(context, "2026-12-01").postponeWithin)).toBe(
      "2026-12-02 to 2026-12-10",
    );
    expect(limitsOf(context, "2026-12-11").actions).not.toContain("postpone");
  });

  it("is not offered for a period goal nor for a settled occurrence", () => {
    expect(
      limitsOf(contextOf(READING, "2026-12-03"), "2026-12-06").actions,
    ).not.toContain("postpone");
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

  it("recounts a period goal from the pages when it is handed back", () => {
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
    const result = applyAction(context, day("2026-12-06"), { kind: "reset" });
    expect(
      result.ok && result.value.kind === "save" && result.value.occurrence,
    ).toMatchObject({ state: "done", amount: 120, resolvedBy: "automatic" });
  });

  it("refuses a date that is not an occurrence of the plan", () => {
    expect(
      outcome(contextOf(GYM, "2026-12-01"), "2026-12-02", { kind: "decline" }),
    ).toBe("refused: dueOn");
  });

  it("offers nothing to hand back on an automatic state", () => {
    const context = contextOf(TIDY, "2026-12-06", [
      {
        dueOn: "2026-12-01",
        state: "missed",
        windowEnd: "2026-12-04",
        resolvedBy: "automatic",
      },
    ]);
    expect(limitsOf(context, "2026-12-01").actions).toEqual([
      "done",
      "decline",
    ]);
  });
});
