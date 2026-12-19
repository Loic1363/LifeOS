import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { LoggedWeight, Operation } from "@lifeos/contracts";
import { dayResponse } from "../../../test/fake-api";
import { weightPlan } from "../../../test/weight-plan-fixtures";
import { lastWeightBefore, toLocalDate } from "../../data";
import { toDaySummary } from "../../data/queries/saved-day";
import {
  DangerZone,
  LineChart,
  OptionList,
  StatusList,
  TextField,
} from "../../ui";
import { lineChartModel } from "../../ui/charts/line-chart-model";
import { bodyChart, bodyHeader } from "../areas/body-view";
import { draftOf, toSentDay, withTypedWeight } from "../daily-entry/day-draft";
import { promptLines } from "../today/day-list-log";
import { hero, scoreBuildUpLine } from "../today/hero";
import { ReleaseNotes } from "../updates/ReleaseNotes";
import {
  foldedNotes,
  isFoldable,
  noteItemCount,
  parseReleaseNotes,
} from "../updates/release-notes";
import {
  historyLine,
  historyTitle,
  operationOverline,
  operationSummary,
  operationTitle,
  releaseRefusalText,
  resultLine,
  stateWord,
  stepLabel,
} from "../updates/updates-view";
import {
  SAMPLE_OLDER_RELEASE,
  SUCCEEDED_OPERATION,
} from "../updates/update-samples";
import {
  AFTER_RESET_STATE,
  EXPIRED_RESET,
  NEVER_RESET_STATE,
  SAMPLE_RESET,
  UNDO_OPERATION,
} from "./fresh-start-samples";
import {
  EVERY_CATEGORY,
  canConfirmReset,
  categoryOptions,
  chosenCategories,
  estimateSummary,
  lastResetAction,
  lastResetStatus,
  resetSummary,
  startDateText,
  undoText,
  undoWarning,
  weightError,
  weightHint,
  weightOf,
} from "./fresh-start-view";
import { englishWording } from "../../style";

const BASE = "https://github.com/owner/lifeos/blob/v0.2.1/";

describe("the view of the Fresh start section", () => {
  it("offers the six categories, all checked at first", () => {
    expect(
      categoryOptions(EVERY_CATEGORY, englishWording).map(
        (option) => option.title,
      ),
    ).toEqual([
      "Drinks and alcohol",
      "Outings",
      "Gym sessions",
      "Other daily entries",
      "Milestones",
      "Routines history",
    ]);
    expect(chosenCategories({ ...EVERY_CATEGORY, gym: false })).toEqual([
      "drinks",
      "outings",
      "daily",
      "milestones",
      "plans",
    ]);
  });

  it("reads a weight with a comma or a point and refuses what a day would not accept", () => {
    expect(weightOf("99,4")).toBe(99.4);
    expect(weightOf("99.45")).toBe(99.45);
    expect(weightOf("")).toBeNull();
    expect(weightOf("19")).toBeNull();
    expect(weightOf("301")).toBeNull();
    expect(weightError("", englishWording)).toBeUndefined();
    expect(weightError("5", englishWording)).toBe(
      "Enter a weight between 20 and 300 kg.",
    );
  });

  it("says how many days will be estimated, or that today's weight is the first", () => {
    expect(weightHint(NEVER_RESET_STATE, englishWording)).toBe(
      "Last recorded weight: 101 kg on Sun 15 Nov 2026. The 11 days since then get an estimated weight, shown as estimated.",
    );
    expect(
      weightHint(
        {
          ...NEVER_RESET_STATE,
          lastWeight: null,
          missingWeightDays: 0,
        },
        englishWording,
      ),
    ).toBe(
      "No weight was recorded before today: today's weight will be the first.",
    );
    expect(
      weightHint(
        { ...NEVER_RESET_STATE, missingWeightDays: 0 },
        englishWording,
      ),
    ).toBe("Last recorded weight: 101 kg on Sun 15 Nov 2026.");
    expect(estimateSummary(NEVER_RESET_STATE, 99.4, englishWording)).toBe(
      "Today's weight: 99.4 kg. 11 days between Sun 15 Nov 2026 and today get an estimated weight.",
    );
  });

  it("confirms only with RESET in capitals and a password", () => {
    expect(canConfirmReset("RESET", "secret")).toBe(true);
    expect(canConfirmReset("reset", "secret")).toBe(false);
    expect(canConfirmReset("RESET ", "secret")).toBe(false);
    expect(canConfirmReset("RESET", "")).toBe(false);
  });

  it("tells the result, the undo and its warning", () => {
    expect(startDateText(SAMPLE_RESET, englishWording)).toBe(
      "LifeOS counts from Fri 27 Nov 2026.",
    );
    expect(resetSummary(SAMPLE_RESET, englishWording)).toBe(
      "Reset: drinks and alcohol, outings, gym sessions, other daily entries, milestones. 11 days got an estimated weight.",
    );
    expect(
      resetSummary(
        { ...SAMPLE_RESET, categories: [], estimatedDays: 0 },
        englishWording,
      ),
    ).toBe("Nothing was deleted.");
    expect(undoText(SAMPLE_RESET, englishWording)).toBe(
      "You can undo it until 4 Dec 2026, 22:10.",
    );
    expect(undoText(EXPIRED_RESET, englishWording)).toBe(
      "It can no longer be undone: more than 7 days have passed.",
    );
    expect(
      undoText(
        {
          ...SAMPLE_RESET,
          undo: {
            ...SAMPLE_RESET.undo,
            state: "unavailable",
            reason: "The updater does not answer.",
          },
        },
        englishWording,
      ),
    ).toBe("It cannot be undone right now. The updater does not answer.");
    expect(undoWarning(SAMPLE_RESET, englishWording)).toContain(
      "Everything entered in LifeOS since 27 Nov 2026, 22:10 will be lost from LifeOS.",
    );
  });

  it("writes the row of System status", () => {
    expect(lastResetStatus(null, englishWording)).toBe(
      "No fresh start was done on this installation.",
    );
    expect(lastResetAction(null, englishWording)).toBeNull();
    expect(
      lastResetStatus(AFTER_RESET_STATE.lastReset, englishWording),
    ).toContain("27 Nov 2026, 22:10: LifeOS counts from Fri 27 Nov 2026.");
    expect(lastResetAction(EXPIRED_RESET, englishWording)).toBe(
      "It can no longer be undone: more than 7 days have passed.",
    );
  });
});

describe("the undo among the operations", () => {
  const done: Operation = {
    ...UNDO_OPERATION,
    state: "succeeded",
    finishedAt: "2026-11-28T10:16:10.000Z",
  };
  const notUndone: Operation = {
    ...UNDO_OPERATION,
    state: "not-applied",
    reason: "The row counts differ.",
    finishedAt: "2026-11-28T10:16:10.000Z",
  };

  it("has its own titles, summaries and words", () => {
    expect(operationTitle(UNDO_OPERATION, englishWording)).toBe(
      "Undoing the fresh start",
    );
    expect(operationOverline(UNDO_OPERATION, englishWording)).toBe(
      "Restore in progress",
    );
    expect(operationTitle(done, englishWording)).toBe(
      "The fresh start was undone",
    );
    expect(operationOverline(done, englishWording)).toBe("Restore finished");
    expect(operationSummary(done, englishWording)).toBe(
      "Your data is back as it was just before the fresh start. Reload the page to see it.",
    );
    expect(resultLine(done, englishWording)).toBe(
      "The data from before the fresh start is back.",
    );
    expect(operationSummary(notUndone, englishWording)).toBe(
      "Nothing changed: the fresh start is still in place. The row counts differ.",
    );
    expect(stateWord(done, englishWording)).toBe("Undone");
    expect(stateWord(notUndone, englishWording)).toBe("Not undone");
    expect(historyTitle(done, englishWording)).toBe("Undo of the fresh start");
    expect(historyLine(done, englishWording)).toContain(
      "Undo of the fresh start, from LifeOS",
    );
  });

  it("names its steps without a version", () => {
    expect(stepLabel("start", UNDO_OPERATION, englishWording)).toBe(
      "Start LifeOS again",
    );
    expect(stepLabel("check-health", UNDO_OPERATION, englishWording)).toBe(
      "Check that LifeOS is healthy",
    );
    expect(stepLabel("restore-backup", UNDO_OPERATION, englishWording)).toBe(
      "Restore the backup of 27 Nov 2026, 22:10",
    );
    expect(
      stepLabel(
        "restore-backup",
        { ...UNDO_OPERATION, restored: null },
        englishWording,
      ),
    ).toBe("Restore the backup taken before the fresh start");
  });

  it("leaves the words of an installation as they were", () => {
    expect(operationOverline(SUCCEEDED_OPERATION, englishWording)).toBe(
      "Installation finished",
    );
    expect(stateWord(SUCCEEDED_OPERATION, englishWording)).toBe("Installed");
    expect(historyTitle(SUCCEEDED_OPERATION, englishWording)).toBe(
      `${SUCCEEDED_OPERATION.fromVersion} → ${SUCCEEDED_OPERATION.toVersion}`,
    );
  });
});

describe("the screen fixes of version 0.2.0", () => {
  const notes = Array.from(
    { length: 8 },
    (_, index) => `- Change ${String(index + 1)}`,
  ).join("\n");

  it("says Installed once: the badge, not a second text", () => {
    expect(
      releaseRefusalText(
        {
          ...SAMPLE_OLDER_RELEASE,
          relation: "installed",
          refusal: "installed",
        },
        englishWording,
      ),
    ).toBeNull();
  });

  it("folds release notes longer than five items", () => {
    const blocks = parseReleaseNotes(`## Changes\n\n${notes}`, BASE);

    expect(noteItemCount(blocks)).toBe(8);
    expect(isFoldable(blocks)).toBe(true);
    expect(noteItemCount(foldedNotes(blocks))).toBe(5);
    expect(foldedNotes(blocks)[0]?.kind).toBe("heading");
    expect(
      isFoldable(
        parseReleaseNotes("- one\n- two\n- three\n- four\n- five", BASE),
      ),
    ).toBe(false);
  });

  it("counts the items of several lists and stops at the fifth", () => {
    const blocks = parseReleaseNotes(
      "- a\n- b\n- c\n\nNext\n\n- d\n- e\n- f\n\nAfter",
      BASE,
    );
    const folded = foldedNotes(blocks);

    expect(noteItemCount(folded)).toBe(5);
    expect(folded.map((block) => block.kind)).toEqual([
      "list",
      "paragraph",
      "list",
    ]);
  });

  it("shows every item on Show all N and folds again on Show less", () => {
    render(<ReleaseNotes notes={notes} sourceUrl={BASE} />);

    expect(screen.getAllByRole("listitem")).toHaveLength(5);
    fireEvent.click(screen.getByRole("button", { name: "Show all 8" }));
    expect(screen.getAllByRole("listitem")).toHaveLength(8);
    fireEvent.click(screen.getByRole("button", { name: "Show less" }));
    expect(screen.getAllByRole("listitem")).toHaveLength(5);
  });

  it("does not offer to fold short notes", () => {
    render(<ReleaseNotes notes={"- one\n- two"} sourceUrl={BASE} />);

    expect(screen.queryByRole("button")).toBeNull();
  });

  it("gives a date field the width of a whole date", () => {
    render(
      <TextField
        label="Registry token expires on"
        type="date"
        width="date"
        value="2026-11-25"
        onChange={() => undefined}
      />,
    );

    const input = screen.getByLabelText("Registry token expires on");
    expect(input.closest("[data-width]")).toHaveAttribute("data-width", "date");
    expect(input).toHaveValue("2026-11-25");
  });

  it("keeps the badge and the title of a status row as two cells of one row", () => {
    render(
      <StatusList
        label="Checks"
        items={[
          { key: "a", state: "ok", title: "Database", detail: "It answers." },
        ]}
      />,
    );

    const row = screen.getByRole("listitem");
    expect(row.children).toHaveLength(2);
    expect(row.children[0]?.textContent).toBe("Fine");
    expect(row.children[1]?.textContent).toBe("DatabaseIt answers.");
  });
});

describe("estimated weights", () => {
  const WEIGHTS: readonly LoggedWeight[] = [
    { date: "2026-11-13", weightKg: 101.2, estimated: false },
    { date: "2026-11-15", weightKg: 101, estimated: false },
    { date: "2026-11-16", weightKg: 100.8, estimated: true },
    { date: "2026-11-17", weightKg: 100.5, estimated: true },
    { date: "2026-11-18", weightKg: 100.2, estimated: false },
  ];
  const sources = {
    weights: WEIGHTS,
    plan: weightPlan(),
    today: "2026-11-18",
    period: "30D",
  } as const;

  it("are handed to the weight chart as lighter points with their note", () => {
    const chart = bodyChart(sources);

    expect(chart.softDates).toEqual([
      toLocalDate("2026-11-16"),
      toLocalDate("2026-11-17"),
    ]);
    expect(chart.softNote).toBe("Estimated");
    expect(chart.summary).toContain("5 weights");
    expect(chart.summary).toContain("2 of them estimated");
  });

  it("add nothing to the chart of an installation without estimates", () => {
    const chart = bodyChart({
      ...sources,
      weights: WEIGHTS.filter((weight) => !weight.estimated),
    });

    expect(chart).not.toHaveProperty("softDates");
    expect(chart).not.toHaveProperty("softNote");
    expect(chart).not.toHaveProperty("markers");
  });

  it("mark the fresh start on the weight chart", () => {
    expect(
      bodyChart({ ...sources, freshStartDate: "2026-11-18" }).markers,
    ).toEqual([{ date: toLocalDate("2026-11-18"), label: "Fresh start" }]);
  });

  it("are not what the header compares the latest weight with", () => {
    expect(bodyHeader(WEIGHTS, weightPlan())).toMatchObject({
      weight: "100.2 kg",
      comparison: "since Sun 15 Nov",
    });
  });

  it("are skipped by the last weigh-in of the entry panel", () => {
    const summaries = [
      toDaySummary(dayResponse("2026-11-15", { weightKg: 101 })),
      toDaySummary(
        dayResponse("2026-11-16", { weightKg: 100.8, weightEstimated: true }),
      ),
    ];

    expect(lastWeightBefore(summaries, "2026-11-18")).toEqual({
      date: "2026-11-15",
      weightKg: 101,
    });
  });

  it("stay estimated while the weight is not typed again, and become real once it is", () => {
    const draft = draftOf(
      dayResponse("2026-11-16", { weightKg: 100.8, weightEstimated: true }),
      englishWording,
    );

    expect(draft.weightEstimated).toBe(true);
    expect(toSentDay({ ...draft, mood: 4 }).input).toMatchObject({
      weightKg: 100.8,
      weightEstimated: true,
    });
    const typed = withTypedWeight(draft, "100.8");
    expect(typed).not.toHaveProperty("weightEstimated");
    expect(toSentDay(typed).input).not.toHaveProperty("weightEstimated");
  });

  it("leave the draft of a real weight as it was", () => {
    const draft = draftOf(
      dayResponse("2026-11-15", { weightKg: 101 }),
      englishWording,
    );

    expect(draft).not.toHaveProperty("weightEstimated");
    expect(toSentDay(draft).input).not.toHaveProperty("weightEstimated");
  });

  it("are still asked for in the list of the day, and say that they are estimated", () => {
    const [estimated] = promptLines(
      dayResponse("2026-11-16", { weightKg: 100.8, weightEstimated: true }),
      englishWording,
    );
    const real = promptLines(
      dayResponse("2026-11-15", { weightKg: 101 }),
      englishWording,
    );

    expect(estimated).toMatchObject({
      name: "Weight",
      value: "Estimated",
    });
    expect(real.map((line) => line.name)).not.toContain("Weight");
  });
});

describe("the line chart with soft points and a marker", () => {
  const points = [
    { date: toLocalDate("2026-11-14"), value: 101 },
    { date: toLocalDate("2026-11-15"), value: 100.8 },
    { date: toLocalDate("2026-11-16"), value: 100.6 },
    { date: toLocalDate("2026-11-18"), value: 100.2 },
  ];
  const series = [{ id: "weight", label: "Weight", points }];
  const softDates = [toLocalDate("2026-11-15"), toLocalDate("2026-11-16")];

  it("plots the soft points apart, whatever the cursor", () => {
    for (const cursor of ["points", "days"] as const) {
      const model = lineChartModel({
        series,
        softDates,
        cursor,
        width: 600,
        size: "lg",
      });

      expect(model?.softDots.map((dot) => dot.value)).toEqual([100.8, 100.6]);
    }
  });

  it("places a marker inside the period and leaves out one outside it", () => {
    const model = lineChartModel({
      series,
      markers: [
        { date: toLocalDate("2026-11-18"), label: "Fresh start" },
        { date: toLocalDate("2026-12-24"), label: "Later" },
      ],
      width: 600,
      size: "lg",
    });

    expect(model?.markers).toEqual([
      { label: "Fresh start", x: model?.box.right, align: "end" },
    ]);
  });

  it("has no soft point and no marker unless asked", () => {
    const model = lineChartModel({ series, width: 600, size: "lg" });

    expect(model?.softDots).toEqual([]);
    expect(model?.markers).toEqual([]);
  });

  it("draws lighter points for the estimates and a labelled line for the fresh start", () => {
    const { container } = render(
      <LineChart
        title="Weight"
        summary="Sample weights"
        series={series}
        softDates={softDates}
        softNote="Estimated"
        markers={[{ date: toLocalDate("2026-11-18"), label: "Fresh start" }]}
        cursor="days"
        formatValue={(value) => `${String(value)} kg`}
      />,
    );

    expect(container.querySelectorAll('[data-part="soft-dot"]')).toHaveLength(
      2,
    );
    expect(container.querySelectorAll('[data-part="dot"]')).toHaveLength(2);
    expect(
      container.querySelector('[data-part="start-marker"] text')?.textContent,
    ).toBe("Fresh start");
  });
});

describe("the score building up", () => {
  it("adds one line to the score card during the thirty days", () => {
    expect(scoreBuildUpLine({ day: 3, days: 30 }, englishWording)).toBe(
      "Your score builds up over the 30 days after your fresh start (day 3 of 30).",
    );
    expect(
      hero(
        {
          score: undefined,
          history: undefined,
          buildUp: { day: 1, days: 30 },
        },
        englishWording,
      ).card.note,
    ).toBe(
      "Your score builds up over the 30 days after your fresh start (day 1 of 30).",
    );
  });

  it("adds nothing otherwise", () => {
    expect(
      hero({ score: undefined, history: undefined }, englishWording).card,
    ).not.toHaveProperty("note");
    expect(
      hero(
        { score: undefined, history: undefined, buildUp: null },
        englishWording,
      ).card,
    ).not.toHaveProperty("note");
  });
});

describe("DangerZone and OptionList", () => {
  it("frames its content under a label that names the danger", () => {
    render(
      <DangerZone title="Fresh start" description="Start counting again.">
        <p>The form</p>
      </DangerZone>,
    );

    const region = screen.getByRole("region", { name: "Fresh start" });
    expect(screen.getByText("Danger zone")).toBeInTheDocument();
    expect(
      within(region).getByText("Start counting again."),
    ).toBeInTheDocument();
    expect(within(region).getByText("The form")).toBeInTheDocument();
  });

  it("toggles an option by its checkbox or by its text", () => {
    const onToggle = vi.fn();
    render(
      <OptionList
        label="What to reset"
        items={[
          {
            key: "gym",
            title: "Gym sessions",
            description: "Deletes every logged workout.",
            checked: true,
          },
          {
            key: "daily",
            title: "Other daily entries",
            description: "Deletes mood, energy and memos.",
            checked: false,
          },
        ]}
        onToggle={onToggle}
      />,
    );

    fireEvent.click(screen.getByRole("checkbox", { name: "Gym sessions" }));
    fireEvent.click(screen.getByText("Deletes mood, energy and memos."));

    expect(onToggle.mock.calls).toEqual([
      ["gym", false],
      ["daily", true],
    ]);
  });
});
