import { goalsSchema } from "@lifeos/contracts";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FakeApi } from "../../../test/fake-api";
import { createDataClient, DataProvider } from "../../data";
import {
  draftOfGoals,
  heldBackErrors,
  isGoalText,
  toGoalErrors,
  toGoalsInput,
} from "./goals-draft";
import { GoalsPanelProvider, useOpenGoals } from "./GoalsPanelProvider";
import { goalSummaries } from "./goals-summaries";
import { englishWording } from "../../style";

const TODAY = "2026-11-12";
const AUTOSAVE_DELAY_MILLISECONDS = 20;

const PLAN = {
  weeklyDrinkLimit: 7,
  weeklyAlcoholFreeDays: 5,
  weeklyRunningKm: 25.5,
  weeklyEnglishEpisodes: 4,
  weeklyEnglishHours: 6.5,
  weeklyPagesRead: 120,
  weeklyNewSenses: 25,
  weeklyOutings: 3,
  weeklyGymSessions: 4,
  nightlySleepMinutes: 465,
  bedtime: "23:30",
  planStartDate: "2026-09-07",
  planStartWeightKg: 101,
  targetWeightKg: 80,
  targetWeightDate: "2027-06-30",
  weeklyWeightChangeKg: -0.5,
} as const;

describe("goals draft", () => {
  it("writes saved goals as text, with a true minus sign", () => {
    expect(draftOfGoals(goalsSchema.parse(PLAN), englishWording)).toEqual({
      weeklyDrinkLimit: "7",
      weeklyAlcoholFreeDays: "5",
      weeklyRunningKm: "25.5",
      weeklyEnglishEpisodes: "4",
      weeklyEnglishHours: "6.5",
      weeklyPagesRead: "120",
      weeklyNewSenses: "25",
      weeklyOutings: "3",
      weeklyGymSessions: "4",
      nightlySleepHours: "7.75",
      bedtime: "23:30",
      planStartDate: "2026-09-07",
      planStartWeightKg: "101",
      targetWeightKg: "80",
      targetWeightDate: "2027-06-30",
      weeklyWeightChangeKg: "−0.5",
    });
  });

  it("writes missing goals as empty fields", () => {
    expect(
      Object.values(draftOfGoals(goalsSchema.parse({}), englishWording)).every(
        (text) => text === "",
      ),
    ).toBe(true);
  });

  it("reads the text back, whatever the decimal or minus sign typed", () => {
    const draft = draftOfGoals(goalsSchema.parse(PLAN), englishWording);
    expect(toGoalsInput(draft)).toEqual(PLAN);
    expect(
      toGoalsInput({
        ...draft,
        weeklyDrinkLimit: "10",
        planStartWeightKg: "100,5",
        weeklyWeightChangeKg: "-0,25",
        targetWeightDate: "",
        weeklyRunningKm: "",
        weeklyPagesRead: "250",
        weeklyOutings: "",
      }),
    ).toMatchObject({
      weeklyPagesRead: 250,
      weeklyOutings: null,
      weeklyDrinkLimit: 10,
      planStartWeightKg: 100.5,
      weeklyWeightChangeKg: -0.25,
      targetWeightDate: null,
      weeklyRunningKm: null,
    });
    expect(
      toGoalsInput({ ...draft, weeklyWeightChangeKg: "−" })
        .weeklyWeightChangeKg,
    ).toBeNull();
  });

  it("accepts only text that can become a valid goal", () => {
    for (const text of ["", "0", "7", "50"]) {
      expect(isGoalText("weeklyDrinkLimit", text)).toBe(true);
    }
    for (const text of ["7.5", "7,5", "100", "a", "-1"]) {
      expect(isGoalText("weeklyDrinkLimit", text)).toBe(false);
    }
    for (const text of ["", "0", "5", "7"]) {
      expect(isGoalText("weeklyAlcoholFreeDays", text)).toBe(true);
    }
    for (const text of ["10", "5.5", "a", "-1"]) {
      expect(isGoalText("weeklyAlcoholFreeDays", text)).toBe(false);
    }
    for (const field of [
      "weeklyEnglishEpisodes",
      "weeklyPagesRead",
      "weeklyNewSenses",
      "weeklyOutings",
    ] as const) {
      for (const text of ["", "1", "12"]) {
        expect(isGoalText(field, text)).toBe(true);
      }
      for (const text of ["1.5", "1,5", "a", "-1", "12345"]) {
        expect(isGoalText(field, text)).toBe(false);
      }
    }
    expect(isGoalText("weeklyPagesRead", "2000")).toBe(true);
    expect(isGoalText("weeklyNewSenses", "500")).toBe(true);
    expect(isGoalText("weeklyEnglishEpisodes", "500")).toBe(false);
    expect(isGoalText("weeklyOutings", "140")).toBe(false);
    expect(isGoalText("weeklyRunningKm", "300.0")).toBe(true);
    expect(isGoalText("weeklyRunningKm", "25.55")).toBe(false);
    expect(isGoalText("targetWeightKg", "79.55")).toBe(true);
    expect(isGoalText("targetWeightKg", "79.555")).toBe(false);
    for (const text of ["-0.5", "−0.5", "+0.25", "-", "0,5"]) {
      expect(isGoalText("weeklyWeightChangeKg", text)).toBe(true);
    }
    expect(isGoalText("weeklyWeightChangeKg", "10")).toBe(false);
    expect(isGoalText("planStartDate", "2026-09-07")).toBe(true);
  });

  it("holds back a target date that is not after the start date", () => {
    const draft = draftOfGoals(goalsSchema.parse(PLAN), englishWording);
    expect(heldBackErrors(draft, englishWording)).toEqual({});
    expect(
      heldBackErrors(
        { ...draft, targetWeightDate: "2026-09-07" },
        englishWording,
      ),
    ).toEqual({ targetWeightDate: "Must be after the start date" });
    expect(
      heldBackErrors({ ...draft, planStartDate: "" }, englishWording),
    ).toEqual({});
  });

  it("puts each issue of the API under its field, the others on the form", () => {
    expect(
      toGoalErrors(
        [
          { path: "weeklyDrinkLimit", message: "Too big" },
          { path: "weeklyDrinkLimit", message: "Second" },
          { path: "", message: "Unexpected" },
        ],
        englishWording,
      ),
    ).toEqual({ weeklyDrinkLimit: "Too big", goals: "Unexpected" });
  });
});

function Opener(): ReactElement {
  const openGoals = useOpenGoals();
  return (
    <button type="button" onClick={openGoals}>
      Edit goals
    </button>
  );
}

describe("goals panel", () => {
  let api: FakeApi;

  function renderPanel(): void {
    render(
      <DataProvider client={createDataClient({ retries: 0 })}>
        <GoalsPanelProvider
          autosaveDelayMilliseconds={AUTOSAVE_DELAY_MILLISECONDS}
        >
          <Opener />
        </GoalsPanelProvider>
      </DataProvider>,
    );
  }

  async function openPanel(): Promise<HTMLElement> {
    const opener = screen.getByRole("button", { name: "Edit goals" });
    opener.focus();
    fireEvent.click(opener);
    const panel = screen.getByRole("dialog", { name: "Goals" });
    await within(panel).findByLabelText("Weekly drink max");
    return panel;
  }

  function sleepSummaryIn(panel: HTMLElement): string | undefined {
    return within(panel)
      .getByRole("region", { name: "Sleep" })
      .querySelector('[data-part="card-header"]')?.textContent;
  }

  function type(panel: HTMLElement, label: string, text: string): void {
    fireEvent.change(within(panel).getByLabelText(label), {
      target: { value: text },
    });
  }

  beforeEach(() => {
    api = new FakeApi(TODAY);
    api.install();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("cannot be opened outside its provider", () => {
    const silenced = vi.spyOn(console, "error").mockImplementation(() => {
      return undefined;
    });
    expect(() => render(<Opener />)).toThrow(/inside its provider/);
    silenced.mockRestore();
  });

  it("shows the saved goals, with the first field focused", async () => {
    api.setGoals(PLAN);
    renderPanel();
    const panel = await openPanel();

    expect(within(panel).getByLabelText("Weekly drink max")).toHaveValue("7");
    expect(within(panel).getByLabelText("Weekly drink max")).toHaveFocus();
    expect(
      within(panel).getByLabelText("Alcohol-free days a week"),
    ).toHaveValue("5");
    expect(within(panel).queryByText(/Suggested/)).not.toBeInTheDocument();
    expect(panel).not.toHaveTextContent(/units/);
    expect(within(panel).getByLabelText("Weekly running distance")).toHaveValue(
      "25.5",
    );
    expect(within(panel).getByLabelText("English episodes a week")).toHaveValue(
      "4",
    );
    expect(within(panel).getByLabelText("English time a week")).toHaveValue(
      "6.5",
    );
    expect(within(panel).getByLabelText("Pages read a week")).toHaveValue(
      "120",
    );
    expect(
      within(panel).getByLabelText("New words and meanings a week"),
    ).toHaveValue("25");
    expect(within(panel).getByLabelText("Outings a week")).toHaveValue("3");
    expect(within(panel).getByLabelText("Start date")).toHaveValue(
      "2026-09-07",
    );
    expect(within(panel).getByLabelText("Start weight")).toHaveValue("101");
    expect(within(panel).getByLabelText("Target weight")).toHaveValue("80");
    expect(within(panel).getByLabelText("Target date")).toHaveValue(
      "2027-06-30",
    );
    expect(
      within(panel).getByLabelText("Weekly weight change target"),
    ).toHaveValue("−0.5");
    expect(
      within(panel)
        .getAllByRole("heading", { level: 3 })
        .map((heading) => heading.textContent),
    ).toEqual([
      "Alcohol",
      "Running",
      "Gym",
      "Sleep",
      "Learning",
      "Social",
      "Weight plan",
      "Weekly weight change",
    ]);
  });

  it("suggests a value only while an alcohol goal is empty", async () => {
    renderPanel();
    const panel = await openPanel();
    const drinkMax = within(panel).getByLabelText("Weekly drink max");
    const freeDays = within(panel).getByLabelText("Alcohol-free days a week");

    expect(drinkMax).toHaveAccessibleDescription("Suggested: 7");
    expect(freeDays).toHaveAccessibleDescription("Suggested: 5");

    type(panel, "Weekly drink max", "6");

    expect(drinkMax).toHaveAccessibleDescription("");
    expect(freeDays).toHaveAccessibleDescription("Suggested: 5");

    type(panel, "Weekly drink max", "");

    expect(drinkMax).toHaveAccessibleDescription("Suggested: 7");
  });

  it("asks for the English time of a week in hours, series and videos together, 5 suggested", async () => {
    renderPanel();
    const panel = await openPanel();
    const field = within(panel).getByLabelText("English time a week");

    expect(field).toHaveAccessibleDescription(
      "Series and videos together. Suggested: 5",
    );

    type(panel, "English time a week", "7,5");

    expect(field).toHaveValue("7,5");
    expect(field).toHaveAccessibleDescription("Series and videos together");
    await waitFor(() => {
      expect(api.lastSavedBody()).toMatchObject({ weeklyEnglishHours: 7.5 });
    });

    type(panel, "English time a week", "7,55");

    expect(field).toHaveValue("7,5");
    expect(isGoalText("weeklyEnglishHours", "100.5")).toBe(true);
    expect(isGoalText("weeklyEnglishHours", "5 h")).toBe(false);
  });

  it("suggests the default weekly targets of Learning and Social while they are empty", async () => {
    renderPanel();
    const panel = await openPanel();
    const suggestionOf = (label: string) => within(panel).getByLabelText(label);

    expect(suggestionOf("English episodes a week")).toHaveAccessibleDescription(
      "Suggested: 5",
    );
    expect(suggestionOf("Pages read a week")).toHaveAccessibleDescription(
      "Suggested: 100",
    );
    expect(
      suggestionOf("New words and meanings a week"),
    ).toHaveAccessibleDescription("Suggested: 30");
    expect(suggestionOf("Outings a week")).toHaveAccessibleDescription(
      "Suggested: 2",
    );

    type(panel, "Outings a week", "3");

    expect(suggestionOf("Outings a week")).toHaveAccessibleDescription("");
  });

  it("saves the weekly targets of Learning and Social, in whole numbers", async () => {
    renderPanel();
    const panel = await openPanel();

    type(panel, "English episodes a week", "7");
    type(panel, "Pages read a week", "150");
    type(panel, "New words and meanings a week", "2.5");
    type(panel, "New words and meanings a week", "20");
    type(panel, "Outings a week", "3");

    expect(await within(panel).findByText("Saved")).toBeInTheDocument();
    expect(api.lastSavedBody()).toMatchObject({
      weeklyEnglishEpisodes: 7,
      weeklyPagesRead: 150,
      weeklyNewSenses: 20,
      weeklyOutings: 3,
    });
    expect(api.goals.weeklyOutings).toBe(3);
  });

  it("edits the gym target: three sessions suggested, saved in whole numbers, one at least", async () => {
    renderPanel();
    const panel = await openPanel();
    const field = (): HTMLElement =>
      within(panel).getByLabelText("Gym sessions a week");

    expect(field()).toHaveAccessibleDescription("Suggested: 3");
    type(panel, "Gym sessions a week", "12");
    expect(field()).toHaveValue("");
    type(panel, "Gym sessions a week", "4");

    expect(await within(panel).findByText("Saved")).toBeInTheDocument();
    expect(api.lastSavedBody()).toMatchObject({ weeklyGymSessions: 4 });
    expect(field()).toHaveAccessibleDescription("");

    type(panel, "Gym sessions a week", "0");

    expect(await within(panel).findByRole("alert")).toHaveTextContent(
      "Too small: expected number to be >=1",
    );
    expect(api.goals.weeklyGymSessions).toBe(4);
  });

  it("edits the nightly sleep in hours: eight suggested, saved in minutes, quarters of an hour only", async () => {
    renderPanel();
    const panel = await openPanel();
    const field = (): HTMLElement =>
      within(panel).getByLabelText("Sleep a night");

    expect(field()).toHaveAccessibleDescription("Suggested: 8");
    type(panel, "Sleep a night", "7.5");

    expect(await within(panel).findByText("Saved")).toBeInTheDocument();
    expect(api.lastSavedBody()).toMatchObject({ nightlySleepMinutes: 450 });
    expect(sleepSummaryIn(panel)).toBe("Sleep7 h 30 min a night");

    type(panel, "Sleep a night", "7.6");

    expect(field()).toHaveAccessibleDescription(
      "From 4 to 12 hours, in quarters of an hour",
    );
    type(panel, "Sleep a night", "13");
    expect(field()).toHaveAccessibleDescription(
      "From 4 to 12 hours, in quarters of an hour",
    );
    expect(api.goals.nightlySleepMinutes).toBe(450);
  });

  it("edits the bedtime as a time of day, and clears it", async () => {
    renderPanel();
    const panel = await openPanel();
    const field = (): HTMLElement => within(panel).getByLabelText("Asleep by");

    expect(field()).toHaveAttribute("type", "time");
    expect(field()).toHaveAccessibleDescription("Suggested: 23:00");
    type(panel, "Asleep by", "23:30");

    expect(await within(panel).findByText("Saved")).toBeInTheDocument();
    expect(api.lastSavedBody()).toMatchObject({ bedtime: "23:30" });
    expect(sleepSummaryIn(panel)).toBe("Sleepasleep by 23:30");

    type(panel, "Asleep by", "");
    await waitFor(() => {
      expect(api.goals.bedtime).toBeNull();
    });
  });

  it("shows under its field a weekly target the API refuses", async () => {
    renderPanel();
    const panel = await openPanel();

    type(panel, "Outings a week", "0");

    expect(await within(panel).findByRole("alert")).toHaveTextContent(
      "Too small: expected number to be >=1",
    );
    expect(within(panel).getByLabelText("Outings a week")).toBeInvalid();
  });

  it("saves every goal together a moment after a change", async () => {
    api.setGoals(PLAN);
    renderPanel();
    const panel = await openPanel();

    type(panel, "Weekly drink max", "1");
    type(panel, "Weekly drink max", "10");
    type(panel, "Alcohol-free days a week", "6");
    type(panel, "Weekly running distance", "30,5");

    expect(await within(panel).findByText("Saved")).toBeInTheDocument();
    expect(api.requestsTo("PUT", "/api/goals")).toHaveLength(1);
    expect(api.lastSavedBody()).toEqual({
      ...PLAN,
      weeklyDrinkLimit: 10,
      weeklyAlcoholFreeDays: 6,
      weeklyRunningKm: 30.5,
    });
    expect(api.goals.weeklyRunningKm).toBe(30.5);
  });

  it("ignores text that cannot become a goal", async () => {
    renderPanel();
    const panel = await openPanel();

    type(panel, "Start weight", "abc");
    type(panel, "Weekly running distance", "25.55");
    type(panel, "Weekly drink max", "7.5");
    type(panel, "Alcohol-free days a week", "10");

    expect(within(panel).getByLabelText("Start weight")).toHaveValue("");
    expect(within(panel).getByLabelText("Weekly running distance")).toHaveValue(
      "",
    );
    expect(within(panel).getByLabelText("Weekly drink max")).toHaveValue("");
    expect(
      within(panel).getByLabelText("Alcohol-free days a week"),
    ).toHaveValue("");
    expect(api.requestsTo("PUT")).toHaveLength(0);
  });

  it("shows what the API refuses under its field, without a retry", async () => {
    renderPanel();
    const panel = await openPanel();

    type(panel, "Weekly drink max", "51");

    expect(await within(panel).findByText("Couldn't save")).toBeInTheDocument();
    const field = within(panel).getByLabelText("Weekly drink max");
    expect(field).toHaveAttribute("aria-invalid", "true");
    expect(field).toHaveAccessibleDescription(/50/);
    expect(within(panel).queryByRole("button", { name: "Retry" })).toBeNull();

    type(panel, "Weekly drink max", "50");
    expect(await within(panel).findByText("Saved")).toBeInTheDocument();
    expect(field).toHaveAttribute("aria-invalid", "false");
  });

  it("keeps a target date that is not after the start date to itself", async () => {
    api.setGoals(PLAN);
    renderPanel();
    const panel = await openPanel();

    type(panel, "Target date", "2026-09-01");

    expect(
      within(panel).getByLabelText("Target date"),
    ).toHaveAccessibleDescription("Must be after the start date");
    await new Promise((resolve) => {
      setTimeout(resolve, AUTOSAVE_DELAY_MILLISECONDS * 3);
    });
    expect(api.requestsTo("PUT")).toHaveLength(0);

    type(panel, "Target date", "2027-03-01");
    expect(await within(panel).findByText("Saved")).toBeInTheDocument();
    expect(api.goals.targetWeightDate).toBe("2027-03-01");
  });

  it("offers a retry when the API cannot be reached", async () => {
    renderPanel();
    const panel = await openPanel();
    api.offline = true;

    type(panel, "Target weight", "80");
    expect(await within(panel).findByText("Couldn't save")).toBeInTheDocument();
    expect(within(panel).getByLabelText("Target weight")).toHaveValue("80");

    api.offline = false;
    fireEvent.click(within(panel).getByRole("button", { name: "Retry" }));
    expect(await within(panel).findByText("Saved")).toBeInTheDocument();
    expect(api.goals.targetWeightKg).toBe(80);
  });

  it("saves at once when it is closed, and gives the focus back", async () => {
    renderPanel();
    const panel = await openPanel();

    type(panel, "Weekly weight change target", "-0.5");
    fireEvent.keyDown(document, { key: "Escape" });

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("button", { name: "Edit goals" })).toHaveFocus();
    await waitFor(() => {
      expect(api.goals.weeklyWeightChangeKg).toBe(-0.5);
    });
  });

  it("shows each goal as a card with its square and a live summary", async () => {
    api.setGoals(PLAN);
    renderPanel();
    const panel = await openPanel();

    const summaryOf = (title: string) =>
      within(panel)
        .getByRole("region", { name: title })
        .querySelector('[data-part="card-header"]')?.textContent;
    expect(summaryOf("Alcohol")).toBe(
      "Alcohol7 drinks max · 5 alcohol-free days",
    );
    expect(summaryOf("Running")).toBe("Running25.5 km a week");
    expect(summaryOf("Learning")).toBe(
      "Learning4 episodes a week · 6 h 30 min of English a week · 120 pages a week · 25 meanings a week",
    );
    expect(summaryOf("Social")).toBe("Social3 outings a week");
    expect(summaryOf("Weight plan")).toBe("Weight plan101 → 80 kg by Jun 2027");
    expect(summaryOf("Weekly weight change")).toBe(
      "Weekly weight change−0.5 kg/week",
    );
    expect(
      [...panel.querySelectorAll("h3 [data-area]")].map((marker) =>
        marker.getAttribute("data-area"),
      ),
    ).toEqual([
      "drinks",
      "activity",
      "gym",
      "sleep",
      "learning",
      "social",
      "body",
      "body",
    ]);

    type(panel, "Weekly drink max", "10");
    expect(summaryOf("Alcohol")).toBe(
      "Alcohol10 drinks max · 5 alcohol-free days",
    );
  });

  it("closes with Done once the change is saved", async () => {
    renderPanel();
    const panel = await openPanel();
    expect(
      within(panel).getByText("Changes save automatically"),
    ).toBeInTheDocument();

    type(panel, "Weekly drink max", "12");
    fireEvent.click(within(panel).getByRole("button", { name: "Done" }));

    expect(screen.queryByRole("dialog")).toBeNull();
    await waitFor(() => {
      expect(api.goals.weeklyDrinkLimit).toBe(12);
    });
  });
});

describe("goal summaries", () => {
  const empty = draftOfGoals(goalsSchema.parse({}), englishWording);

  it("says what is not set", () => {
    expect(goalSummaries(empty, englishWording)).toEqual({
      alcohol: "No max set",
      running: "Not set",
      gym: "Not set",
      sleep: "Not set",
      learning: "Not set",
      social: "Not set",
      plan: "Not set",
      weeklyChange: "Not set",
    });
  });

  it("joins the weekly targets of Learning that are set, and gives the outings of Social", () => {
    expect(
      goalSummaries(
        {
          ...empty,
          weeklyEnglishEpisodes: "5",
          weeklyNewSenses: "30",
          weeklyOutings: "1",
        },
        englishWording,
      ),
    ).toMatchObject({
      learning: "5 episodes a week · 30 meanings a week",
      social: "1 outing a week",
    });
  });

  it("gives the weekly English time among the targets of Learning", () => {
    expect(
      goalSummaries(
        {
          ...empty,
          weeklyEnglishEpisodes: "5",
          weeklyEnglishHours: "7,5",
          weeklyNewSenses: "30",
        },
        englishWording,
      ).learning,
    ).toBe(
      "5 episodes a week · 7 h 30 min of English a week · 30 meanings a week",
    );
    expect(
      goalSummaries({ ...empty, weeklyEnglishHours: "5" }, englishWording)
        .learning,
    ).toBe("5 h of English a week");
  });

  it("gives the nightly sleep and the bedtime", () => {
    expect(
      goalSummaries(
        { ...empty, nightlySleepHours: "8", bedtime: "23:30" },
        englishWording,
      ).sleep,
    ).toBe("8 h a night · asleep by 23:30");
    expect(
      goalSummaries({ ...empty, nightlySleepHours: "7,25" }, englishWording)
        .sleep,
    ).toBe("7 h 15 min a night");
  });

  it("gives the gym sessions a week", () => {
    expect(
      goalSummaries({ ...empty, weeklyGymSessions: "3" }, englishWording).gym,
    ).toBe("3 sessions a week");
    expect(
      goalSummaries({ ...empty, weeklyGymSessions: "1" }, englishWording).gym,
    ).toBe("1 session a week");
  });

  it("joins the drink max and the alcohol-free days, in the singular for one", () => {
    expect(
      goalSummaries(
        {
          ...empty,
          weeklyDrinkLimit: "7",
          weeklyAlcoholFreeDays: "5",
        },
        englishWording,
      ).alcohol,
    ).toBe("7 drinks max · 5 alcohol-free days");
    expect(
      goalSummaries({ ...empty, weeklyDrinkLimit: "1" }, englishWording)
        .alcohol,
    ).toBe("1 drink max");
    expect(
      goalSummaries({ ...empty, weeklyAlcoholFreeDays: "1" }, englishWording)
        .alcohol,
    ).toBe("No max set · 1 alcohol-free day");
    expect(
      goalSummaries({ ...empty, weeklyDrinkLimit: "0" }, englishWording)
        .alcohol,
    ).toBe("0 drinks max");
  });

  it("names the target alone while the plan has no start weight", () => {
    expect(
      goalSummaries({ ...empty, targetWeightKg: "80" }, englishWording).plan,
    ).toBe("Target 80 kg");
  });

  it("leaves the date out of the plan while it is not a full date", () => {
    expect(
      goalSummaries(
        {
          ...empty,
          planStartWeightKg: "101",
          targetWeightKg: "80",
          targetWeightDate: "2027-0",
        },
        englishWording,
      ).plan,
    ).toBe("101 → 80 kg");
  });
});
