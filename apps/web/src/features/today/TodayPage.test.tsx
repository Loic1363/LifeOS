import {
  cleanup,
  fireEvent,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FakeApi } from "../../../test/fake-api";
import { garminNight, garminRun } from "../../../test/fake-garmin-api";
import { SCORE, scoreHistory } from "../../../test/score-fixtures";
import {
  NARROW_VIEWPORT_WIDTH,
  setViewportWidth,
} from "../../../test/viewport";
import { addDays } from "../../data";
import {
  dayCard,
  findDayCards,
  kpi,
  milestone,
  progress,
  renderToday,
  weekRecap,
} from "../../../test/render-today";

const TODAY = "2026-11-11";
const YESTERDAY = "2026-11-10";

let api: FakeApi;

beforeEach(() => {
  api = new FakeApi(TODAY);
  api.install();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function fillToday(): void {
  api.setDay("2026-11-06", { weightKg: 82.9 });
  api.setDay("2026-11-09", { weightKg: 82.45 });
  api.setDay(TODAY, {
    weightKg: 82.1,
    drinks: [
      { type: "water", quantity: 6 },
      { type: "coffee", quantity: 2 },
      { type: "beer", quantity: 3 },
    ],
    outings: [
      {
        description: "Shopping at Rive Gauche",
        start: "13:00",
        end: "16:00",
        people: ["Romain"],
      },
      {
        description: "Birthday at Chez Franz",
        start: "22:00",
        end: "02:30",
      },
    ],
    mood: 4,
    energy: 2,
  });
  api.setGoals({
    weeklyDrinkLimit: 7,
    weeklyAlcoholFreeDays: 5,
    weeklyWeightChangeKg: -0.35,
  });
  api.streak = { current: 1, longest: 12 };
}

describe("the Today header", () => {
  it("starts on the default day of the API", async () => {
    renderToday();

    expect(
      await screen.findByRole("heading", { level: 1, name: "Wed 11 Nov" }),
    ).toBeInTheDocument();
    expect(api.requestsTo("GET", "/api/days/default")).toHaveLength(1);
    expect(screen.getByLabelText("Jump to a day")).toHaveValue(TODAY);
    expect(screen.getByLabelText("Jump to a day")).toHaveAttribute(
      "max",
      TODAY,
    );
    expect(screen.getByRole("button", { name: "Log day" })).toBeInTheDocument();
  });

  it("joins previous, today and next in one group and disables next on today", async () => {
    renderToday();
    await findDayCards();

    const group = screen.getByRole("group", { name: "Day" });
    expect(
      within(group)
        .getAllByRole("button")
        .map((button) => button.getAttribute("aria-label")),
    ).toEqual(["Previous day", "Go to today", "Next day"]);
    expect(
      within(group).getByRole("button", { name: "Next day" }),
    ).toBeDisabled();
  });

  it("goes to the previous day, then forward, then back to today", async () => {
    api.setDay(YESTERDAY, { weightKg: 82.45 });
    renderToday();
    await findDayCards();
    const group = screen.getByRole("group", { name: "Day" });

    fireEvent.click(
      within(group).getByRole("button", { name: "Previous day" }),
    );
    expect(
      await screen.findByRole("heading", { level: 1, name: "Tue 10 Nov" }),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(dayCard("Weight")).toHaveTextContent("82.45 kg");
    });
    expect(
      within(group).getByRole("button", { name: "Next day" }),
    ).toBeEnabled();

    fireEvent.click(
      within(group).getByRole("button", { name: "Previous day" }),
    );
    await screen.findByRole("heading", { level: 1, name: "Mon 9 Nov" });
    fireEvent.click(within(group).getByRole("button", { name: "Next day" }));
    await screen.findByRole("heading", { level: 1, name: "Tue 10 Nov" });

    fireEvent.click(within(group).getByRole("button", { name: "Go to today" }));
    expect(
      await screen.findByRole("heading", { level: 1, name: "Wed 11 Nov" }),
    ).toBeInTheDocument();
    expect(
      within(group).getByRole("button", { name: "Next day" }),
    ).toBeDisabled();
  });

  it("jumps to a past day from the date field and refuses a future day", async () => {
    renderToday();
    await findDayCards();
    const field = screen.getByLabelText("Jump to a day");

    fireEvent.change(field, { target: { value: "2026-03-05" } });
    expect(
      await screen.findByRole("heading", { level: 1, name: "Thu 5 Mar" }),
    ).toBeInTheDocument();

    fireEvent.change(field, { target: { value: "2026-12-25" } });
    expect(
      screen.getByRole("heading", { level: 1, name: "Thu 5 Mar" }),
    ).toBeInTheDocument();
    expect(api.requestsTo("GET", "/api/days/2026-12-25")).toHaveLength(0);
  });
});

function fillGarmin(): void {
  for (let offset = -30; offset < 0; offset += 1) {
    api.garmin.setDay({
      date: addDays(TODAY, offset),
      steps: 8787,
      restingHeartRate: 54,
      sleep: garminNight({ score: 72 }),
    });
  }
  api.garmin.setDay({
    date: TODAY,
    steps: 9842,
    restingHeartRate: 52,
    minHeartRate: 47,
    maxHeartRate: 171,
    sleep: garminNight({
      score: 78,
      totalSeconds: 7 * 3600 + 12 * 60,
      startLocal: `${TODAY}T01:30:00`,
      endLocal: `${TODAY}T07:51:00`,
    }),
  });
  api.garmin.addActivity(garminRun(1, "2026-11-09", 10_200));
  api.garmin.addActivity(
    garminRun(2, TODAY, 8200, { durationSeconds: 8.2 * 322 }),
  );
  api.setGoals({ weeklyRunningKm: 20 });
}

describe("the Garmin values of Today", () => {
  it("adds sleep score, steps and resting heart rate to the KPI row", async () => {
    fillGarmin();
    renderToday();
    await findDayCards();

    await waitFor(() => {
      expect(kpi("Sleep score")).toHaveTextContent("786 vs 7-day average");
    });
    expect(kpi("Resting heart rate")).toHaveTextContent("52bpm2 vs last month");
    expect(within(kpi("Sleep score")).getByText("6")).toHaveAttribute(
      "data-direction",
      "positive",
    );
    expect(within(kpi("Resting heart rate")).getByText("2")).toHaveAttribute(
      "data-trend",
      "down",
    );
    const labels = within(screen.getByRole("region", { name: "Key figures" }))
      .getAllByRole("heading")
      .map((heading) => heading.textContent);
    expect(labels).toEqual([
      "Weight",
      "Sleep score",
      "Steps",
      "Resting heart rate",
      "Alcohol this week",
      "Streak",
    ]);
  });

  it("does not compare the steps of the current day and reads so far today", async () => {
    fillGarmin();
    renderToday();
    await findDayCards();

    await waitFor(() => {
      expect(kpi("Steps")).toHaveTextContent(/^Steps9,842so far today$/);
    });
    const soFar = within(kpi("Steps")).getByText("so far today");
    expect(soFar).not.toHaveAttribute("data-direction");
    expect(kpi("Steps").querySelector("[data-delta]")).toBeNull();
    expect(kpi("Steps").querySelector("svg")).toBeNull();
  });

  it("keeps the normal comparison of the steps on a past day", async () => {
    fillGarmin();
    api.garmin.setDay({ date: YESTERDAY, steps: 9842 });
    renderToday();
    await findDayCards();

    fireEvent.click(screen.getByRole("button", { name: "Previous day" }));

    await waitFor(() => {
      expect(kpi("Steps")).toHaveTextContent("9,84212 % vs last week");
    });
    expect(within(kpi("Steps")).queryByText("so far today")).toBeNull();
  });

  it("fills the Sleep, Activity and Heart cards", async () => {
    fillGarmin();
    renderToday();
    await findDayCards();

    await waitFor(() => {
      expect(dayCard("Run")).toHaveTextContent(
        "Run8.2 km · 5:22 /km18:30 to 19:14",
      );
    });
    expect(dayCard("Sleep")).toHaveTextContent("Sleep7 h 12 min01:30 to 07:51");
    expect(dayCard("Heart")).toHaveTextContent(
      "Heart47 to 171 bpmlowest and highest",
    );
  });

  it("shows the running of the week against the weekly goal", async () => {
    fillGarmin();
    renderToday();

    const bar = await within(weekRecap()).findByRole("progressbar", {
      name: "Running this week",
    });
    await waitFor(() => {
      expect(bar).toHaveAttribute("aria-valuetext", "18.4 of 20 km");
    });
    expect(within(weekRecap()).getByText("2 runs")).toBeInTheDocument();
    expect(weekRecap()).not.toHaveTextContent(/left/);
  });

  it("charts the running distance of the last 12 ISO weeks with the weekly goal", async () => {
    fillGarmin();
    api.garmin.addActivity(garminRun(3, "2026-10-21", 21_000));
    renderToday();

    const chart = await within(weekRecap()).findByRole("figure", {
      name: "Running · 12 weeks",
    });
    await waitFor(() => {
      expect(chart.querySelectorAll('[data-part="bar"]')).toHaveLength(12);
    });
    const bars = [...chart.querySelectorAll('[data-part="bar"]')];
    expect(
      bars.filter((bar) => bar.getAttribute("data-emphasis") === "true"),
    ).toEqual([bars.at(-1)]);
    expect(within(chart).getByText("Goal 20 km")).toBeInTheDocument();
    expect(within(chart).getByText("W46")).toBeInTheDocument();
    expect(
      within(chart).getByText(
        "3.3 km a week on average · goal reached in 1 of 12 weeks",
      ),
    ).toBeInTheDocument();
    expect(
      api
        .requestsTo("GET", "/api/garmin/running-weeks")
        .map((request) => request.query),
    ).toContain("from=2026-W35&to=2026-W46");
  });

  it("says so instead of charting when the 12 weeks hold no run", async () => {
    renderToday();

    const chart = await within(weekRecap()).findByRole("figure", {
      name: "Running · 12 weeks",
    });
    expect(
      await within(chart).findByText("No run in these 12 weeks"),
    ).toBeInTheDocument();
    expect(chart.querySelector("svg")).toBeNull();
  });
});

describe("the hero row", () => {
  const UNDER_100 = {
    thresholdKg: 100,
    fromKg: 111.5,
    remainingKg: 1.7,
    progress: 0.852174,
    estimatedDate: "2026-12-02",
  };

  function fillJourney(): void {
    api.setDay("2025-11-17", { weightKg: 111.5 });
    api.setDay("2026-11-09", { weightKg: 102.1 });
    api.setDay(TODAY, { weightKg: 101.7 });
    api.setGoals({
      targetWeightKg: 80,
      weeklyDrinkLimit: 7,
      weeklyRunningKm: 20,
    });
  }

  it("shows the evolution score out of 1000 with its change over 30 days", async () => {
    api.score = SCORE;
    renderToday();
    await findDayCards();
    const row = progress();

    await waitFor(() => {
      expect(row).toHaveTextContent(
        "Evolution score520/ 1000+38 over the last 30 days of habits",
      );
    });
    expect(
      within(row).getByRole("heading", { level: 3, name: "Evolution score" }),
    ).toBeInTheDocument();
    expect(within(row).getByText("+38")).toHaveAttribute(
      "data-direction",
      "positive",
    );
    expect(api.requestsTo("GET", "/api/score").at(-1)?.query).toBe("");
  });

  it("shows the three pillars as inline bars with their description and points", async () => {
    api.score = SCORE;
    renderToday();
    await findDayCards();
    const row = progress();

    const health = await within(row).findByRole("progressbar", {
      name: "Health",
    });
    expect(health).toHaveAttribute("aria-valuetext", "236 / 400");
    expect(health).toHaveAttribute("aria-valuenow", "59");
    expect(health.parentElement).toHaveAttribute("data-layout", "inline");
    expect(
      within(row).getByRole("progressbar", { name: "Social" }),
    ).toHaveAttribute("aria-valuetext", "200 / 300");
    expect(
      within(row).getByText("Sleep, alcohol, running, weight, gym, home"),
    ).toBeInTheDocument();
    expect(
      within(row).getByRole("progressbar", { name: "Learning" }),
    ).toHaveAttribute("aria-valuetext", "84 / 300");
    expect(
      within(row).getByText("English, reading, vocabulary"),
    ).toBeInTheDocument();
    expect(
      within(row).getByRole("group", { name: "Social" }),
    ).toHaveTextContent("SocialPeople seen200/ 300");
  });

  it("shows the Learning points over a measured track, never as not tracked", async () => {
    api.score = SCORE;
    renderToday();
    await findDayCards();
    const row = progress();

    const learning = await within(row).findByRole("progressbar", {
      name: "Learning",
    });
    await waitFor(() => {
      expect(learning).toHaveAttribute("aria-valuetext", "84 / 300");
    });
    expect(learning).toHaveAttribute("aria-valuenow", "28");
    expect(learning).toHaveAttribute("data-state", "measured");
    expect(within(row).queryByText("Not tracked yet")).not.toBeInTheDocument();
    expect(
      within(row).getByRole("progressbar", { name: "Health" }),
    ).toHaveAttribute("data-state", "measured");
    expect(
      within(row)
        .getAllByRole("progressbar")
        .map((bar) => bar.getAttribute("aria-labelledby") !== null),
    ).toEqual([true, true, true]);
  });

  it("shows the criteria of a pillar and their points on focus and on hover", async () => {
    api.score = SCORE;
    renderToday();
    await findDayCards();
    const row = progress();
    const health = await within(row).findByRole("group", { name: "Health" });
    expect(within(row).queryByRole("tooltip")).not.toBeInTheDocument();

    fireEvent.focus(health);

    const criteria = within(row).getByRole("tooltip");
    expect(
      within(criteria)
        .getAllByRole("term")
        .map((term) => term.textContent),
    ).toEqual([
      "Sleep",
      "Alcohol",
      "Running",
      "Weight plan",
      "Gym",
      "Home upkeep",
    ]);
    expect(
      within(criteria)
        .getAllByRole("definition")
        .map((definition) => definition.textContent),
    ).toEqual([
      "54 / 70",
      "47 / 70",
      "26 / 65",
      "33 / 65",
      "38 / 65",
      "8 sessions in 30 days · 3 a week",
      "38 / 65",
      "13 done · 4 declined · 9 missed in 30 days",
    ]);

    fireEvent.blur(health);
    fireEvent.mouseEnter(within(row).getByRole("group", { name: "Social" }));

    expect(within(row).getByRole("tooltip")).toHaveTextContent(
      "Outings200 / 3006 outings in 30 days · 2 a week",
    );

    fireEvent.mouseLeave(within(row).getByRole("group", { name: "Social" }));
    fireEvent.focus(within(row).getByRole("group", { name: "Learning" }));

    const learning = within(row).getByRole("tooltip");
    expect(
      within(learning)
        .getAllByRole("term")
        .map((term) => term.textContent),
    ).toEqual(["English episodes", "Reading", "Vocabulary"]);
    expect(
      within(learning)
        .getAllByRole("definition")
        .map((definition) => definition.textContent),
    ).toEqual([
      "48 / 120",
      "9 episodes in 30 days · 5 a week",
      "24 / 120",
      "86 pages in 30 days · 100 a week",
      "12 / 60",
      "26 meanings in 30 days · 30 a week",
    ]);
  });

  it("draws the score history of the last 26 weeks", async () => {
    api.score = SCORE;
    api.scoreHistory = scoreHistory(
      "2026-05-20",
      TODAY,
      (index) => 386 + index * 2,
    );
    renderToday();
    await findDayCards();

    const chart = await within(progress()).findByRole("img", {
      name: "Evolution score per week over 26 weeks: from 386 on Sun 24 May 2026 to 436 on Wed 11 Nov 2026.",
    });
    expect(chart.querySelector('[data-part="line"]')).not.toBeNull();
    expect(chart.querySelector('[data-part="latest"]')).not.toBeNull();
    expect(api.requestsTo("GET", "/api/score/history").at(-1)?.query).toBe(
      `from=2026-05-20&to=${TODAY}`,
    );
  });

  it("leaves the weight journey, the running and the alcohol to the week recap", async () => {
    fillJourney();
    api.score = SCORE;
    renderToday();
    await findDayCards();
    await within(progress()).findByRole("progressbar", { name: "Health" });

    for (const name of [
      "Weight journey",
      "Running this week",
      "Alcohol this week",
    ]) {
      expect(
        within(progress()).queryByRole("progressbar", { name }),
      ).not.toBeInTheDocument();
      expect(
        within(weekRecap()).getByRole("progressbar", { name }),
      ).toBeInTheDocument();
    }
    expect(api.requestsTo("GET", "/api/weights")).toHaveLength(0);
  });

  it("shows the next milestone with its estimate and the records", async () => {
    fillJourney();
    api.corridor = {
      plan: null,
      points: [],
      status: null,
      nextThreshold: UNDER_100,
    };
    api.records = {
      longestRun: { activityId: 9001, date: "2026-11-08", distanceM: 12_350.4 },
      bestSleep: { date: "2026-11-03", score: 91 },
      longestStreak: { days: 39 },
    };
    renderToday();
    await findDayCards();
    const row = milestone();

    const bar = await within(row).findByRole("progressbar", {
      name: "Under 100 kg",
    });
    expect(bar).toHaveAttribute("aria-valuenow", "85");
    expect(
      within(row).getByRole("heading", { level: 3, name: "Next milestone" }),
    ).toBeInTheDocument();
    expect(within(row).getByText("1.7 kg").parentElement).toHaveTextContent(
      /^1\.7 kg to go$/,
    );
    expect(
      within(row).getByText("about 3 weeks at your pace"),
    ).toBeInTheDocument();
    expect(row).not.toHaveTextContent("·");
    const records = within(
      await within(row).findByRole("list", { name: "Records" }),
    ).getAllByRole("listitem");
    expect(records.map((record) => record.textContent)).toEqual([
      "Longest run 12.4 kmSun 8 Nov",
      "Best sleep score in 30 nights 91Tue 3 Nov",
      "Longest logging streak 39 days",
    ]);
  });

  it("omits the milestone once the target is reached and every record without data", async () => {
    fillJourney();
    api.records = {
      longestRun: null,
      bestSleep: null,
      longestStreak: { days: 2 },
    };
    renderToday();
    await findDayCards();
    const row = milestone();

    const records = await within(row).findByRole("list", { name: "Records" });
    expect(within(records).getAllByRole("listitem")).toHaveLength(1);
    expect(
      within(row).queryByRole("heading", { name: "Next milestone" }),
    ).not.toBeInTheDocument();
    expect(within(row).queryByText(/Longest run/)).not.toBeInTheDocument();
    expect(within(row).queryByText(/Best sleep/)).not.toBeInTheDocument();
  });

  it("keeps showing the current state when a past day is selected", async () => {
    fillJourney();
    api.score = SCORE;
    api.setDay(YESTERDAY, { drinks: [{ type: "beer", quantity: 2 }] });
    renderToday();
    await findDayCards();
    await waitFor(() => {
      expect(progress()).toHaveTextContent("520/ 1000+38");
    });

    fireEvent.change(screen.getByLabelText("Jump to a day"), {
      target: { value: "2026-11-03" },
    });
    await screen.findByRole("heading", { level: 1, name: "Tue 3 Nov" });

    await waitFor(() => {
      expect(
        within(weekRecap("Week 45")).getByRole("progressbar", {
          name: "Alcohol in Week 45",
        }),
      ).toHaveAttribute("aria-valuetext", "0 of 7 max");
    });
    expect(progress()).toHaveTextContent("520/ 1000+38");
    expect(
      api.requestsTo("GET", "/api/score").map((request) => request.query),
    ).toEqual([""]);
    expect(
      api
        .requestsTo("GET", "/api/score/history")
        .map((request) => request.query),
    ).toEqual([`from=2026-05-20&to=${TODAY}`]);
  });

  it("reads the score again after a day is saved", async () => {
    renderToday();
    await findDayCards();
    await waitFor(() => {
      expect(progress()).toHaveTextContent("Evolution score0/ 1000");
    });
    api.score = SCORE;

    fireEvent.click(screen.getByRole("button", { name: "Log day" }));
    fireEvent.click(
      within(await screen.findByRole("radiogroup", { name: "Mood" })).getByRole(
        "radio",
        { name: "4" },
      ),
    );

    await waitFor(() => {
      expect(progress()).toHaveTextContent("520/ 1000+38");
    });
  });

  it("says what is missing on a new installation, without invented figures", async () => {
    renderToday();
    await findDayCards();
    const row = progress();

    await waitFor(() => {
      expect(row).toHaveTextContent(
        "Evolution score0/ 10000 over the last 30 days of habits",
      );
    });
    expect(within(row).queryByText("Not tracked yet")).not.toBeInTheDocument();
    expect(
      within(row).getByRole("progressbar", { name: "Learning" }),
    ).toHaveAttribute("aria-valuetext", "0 / 300");
    expect(
      await within(row).findByText("No score history yet"),
    ).toBeInTheDocument();
    expect(
      await within(milestone()).findByText("No milestone or record yet"),
    ).toBeInTheDocument();
    expect(document.body).not.toHaveTextContent(/coming soon/i);
  });
});

describe("the KPI row", () => {
  it("shows an empty day", async () => {
    renderToday();
    await findDayCards();

    await waitFor(() => {
      expect(kpi("Streak")).toHaveTextContent("0days0 days logged this week");
      expect(kpi("Alcohol this week")).toHaveTextContent(
        "0drinks0 alcohol-free days",
      );
    });
    expect(kpi("Weight")).toHaveTextContent(/^WeightNot logged$/);
    expect(() => kpi("Mood · Energy")).toThrow();
    expect(
      within(screen.getByRole("region", { name: "Key figures" })).getAllByRole(
        "article",
      ),
    ).toHaveLength(6);
    expect(
      screen
        .getByRole("region", { name: "Key figures" })
        .querySelector("[data-direction]"),
    ).toBeNull();
  });

  it("shows a filled day with its deltas", async () => {
    fillToday();
    api.setDay("2026-11-03", { drinks: [{ type: "beer", quantity: 5 }] });
    renderToday();
    await findDayCards();

    await waitFor(() => {
      expect(kpi("Weight")).toHaveTextContent("82.1kg0.8 kg this week");
      expect(kpi("Alcohol this week")).toHaveTextContent(
        "3drinks2 fewer than last week1 of 5 alcohol-free days",
      );
      expect(kpi("Streak")).toHaveTextContent("1day2 days logged this week");
    });
    expect(within(kpi("Weight")).getByText("0.8 kg")).toHaveAttribute(
      "data-direction",
      "positive",
    );
    expect(within(kpi("Weight")).getByText("0.8 kg")).toHaveAttribute(
      "data-trend",
      "down",
    );
    expect(within(kpi("Weight")).getByText("this week")).not.toHaveAttribute(
      "data-direction",
    );
    const fewer = within(kpi("Alcohol this week")).getByText("2 fewer");
    expect(fewer).toHaveAttribute("data-direction", "positive");
    expect(fewer).toHaveAttribute("data-trend", "down");
    expect(
      within(kpi("Alcohol this week")).getByText("than last week"),
    ).not.toHaveAttribute("data-direction");
  });

  it("turns the alcohol figure negative with more drinks than the same days of last week", async () => {
    fillToday();
    api.setDay("2026-11-03", { drinks: [{ type: "beer", quantity: 1 }] });
    api.setGoals({ weeklyDrinkLimit: 7 });
    renderToday();
    await findDayCards();

    await waitFor(() => {
      expect(
        within(kpi("Alcohol this week")).getByText("2 more"),
      ).toHaveAttribute("data-direction", "negative");
    });
    expect(kpi("Alcohol this week")).toHaveTextContent("1 alcohol-free day");
    expect(within(kpi("Weight")).getByText("0.8 kg")).toHaveAttribute(
      "data-direction",
      "neutral",
    );
  });
});

describe("the day tiles", () => {
  it("shows hatched tiles for an empty day, and plain ones for no outing and no workout", async () => {
    renderToday();
    const section = await findDayCards();

    const cards = within(section).getAllByRole("article");
    expect(cards.map((card) => card.getAttribute("data-state"))).toEqual([
      "empty",
      "empty",
      "empty",
      "empty",
      "empty",
      "filled",
      "empty",
      "filled",
      "empty",
    ]);
    expect(cards.map((card) => card.textContent)).toEqual([
      "WeightNot logged",
      "SleepNo Garmin data",
      "ActivityNo Garmin data",
      "HeartNo Garmin data",
      "DrinksNot logged",
      "SocialNo outing",
      "LearningNot logged",
      "GymNo workout",
      "Mood and energyNot logged",
    ]);
  });

  it("shows the values of a filled day as a title, a value and one detail line", async () => {
    fillToday();
    renderToday();
    await findDayCards();

    expect(dayCard("Weight")).toHaveTextContent("Weight82.1 kg");
    expect(dayCard("Weight")).toHaveAttribute("data-area", "body");
    expect(dayCard("Drinks")).toHaveTextContent(
      "Drinks3 beers · 1.5 LWater 1.5 L · coffee 2 cups",
    );
    expect(dayCard("Social")).toHaveTextContent(
      "Social2 outings13:00 to 02:30 · with Romain",
    );
    expect(
      within(screen.getByRole("region", { name: "Day" }))
        .getAllByRole("article")
        .every((tile) => tile.querySelectorAll("p").length <= 2),
    ).toBe(true);
    expect(dayCard("Mood and energy")).toHaveTextContent(
      "Mood 4/5 · Energy 2/5",
    );
    expect(dayCard("Mood and energy")).toHaveAttribute("data-area", "neutral");
    expect(dayCard("Sleep")).toHaveAttribute("data-state", "empty");
  });

  it("keeps the Social tile on single lines, its whole text in the tooltip and in the name of its control", async () => {
    fillToday();
    renderToday();
    await findDayCards();
    const social = dayCard("Social");

    expect(social).toHaveAttribute("data-lines", "single");
    expect(social).toHaveAttribute(
      "title",
      "2 outings · 13:00 to 02:30 · with Romain",
    );
    expect(
      within(social).getByRole("button", {
        name: "Log outings: 2 outings · 13:00 to 02:30 · with Romain",
      }),
    ).toBeInTheDocument();
    expect(social.closest("li")).toHaveAttribute("data-lines", "single");
    expect(dayCard("Drinks")).toHaveAttribute("data-lines", "wrap");
    expect(dayCard("Drinks").closest("li")).toHaveAttribute(
      "data-lines",
      "wrap",
    );
    expect(dayCard("Drinks")).not.toHaveAttribute("title");
  });

  it("lists the nine tiles in one list, each with a control that covers it", async () => {
    renderToday({ onOpenArea: vi.fn() });
    const section = await findDayCards();

    const list = within(section).getByRole("list", { name: "Day tiles" });
    expect(within(list).getAllByRole("listitem")).toHaveLength(9);
    expect(
      within(list)
        .getAllByRole("button")
        .map((button) => button.getAttribute("aria-label")),
    ).toEqual([
      "Log body",
      "Open Sleep",
      "Open Activity",
      "Open Heart",
      "Log drinks",
      "Log outings",
      "Log learning",
      "Log workout",
      "Log mood and energy",
    ]);
  });

  it("opens the area page of Sleep, Activity and Heart from their tile", async () => {
    const onOpenArea = vi.fn();
    renderToday({ onOpenArea });
    await findDayCards();

    fireEvent.click(screen.getByRole("button", { name: "Open Sleep" }));
    fireEvent.click(screen.getByRole("button", { name: "Open Activity" }));
    fireEvent.click(screen.getByRole("button", { name: "Open Heart" }));

    expect(onOpenArea.mock.calls).toEqual([["sleep"], ["activity"], ["heart"]]);
    expect(screen.queryByRole("dialog", { name: "Log day" })).toBeNull();
  });

  it("follows the width: three columns by default, one row from 1800 px, two columns with Social across both on a phone", async () => {
    renderToday();
    const section = await findDayCards();
    const list = within(section).getByRole("list", { name: "Day tiles" });
    const titles = (): (string | null)[] =>
      within(list)
        .getAllByRole("heading")
        .map((heading) => heading.textContent);

    expect(list).toHaveAttribute("data-arrangement", "grid");
    expect(titles().slice(4, 7)).toEqual(["Drinks", "Social", "Learning"]);
    cleanup();

    setViewportWidth(1920);
    renderToday();
    expect(
      within(await findDayCards()).getByRole("list", { name: "Day tiles" }),
    ).toHaveAttribute("data-arrangement", "row");
    cleanup();

    setViewportWidth(NARROW_VIEWPORT_WIDTH);
    renderToday();
    const phone = within(await findDayCards()).getByRole("list", {
      name: "Day tiles",
    });
    expect(phone).toHaveAttribute("data-arrangement", "pairs");
    expect(
      within(phone)
        .getAllByRole("heading")
        .map((heading) => heading.textContent),
    ).toEqual([
      "Weight",
      "Sleep",
      "Activity",
      "Heart",
      "Drinks",
      "Learning",
      "Social",
      "Gym",
      "Mood and energy",
    ]);
    expect(
      within(phone)
        .getAllByRole("listitem")
        .map((item) => item.getAttribute("data-span")),
    ).toEqual(["one", "one", "one", "one", "one", "one", "full", "one", "one"]);
  });

  it("opens the panel on the section of a manual tile", async () => {
    renderToday();
    await findDayCards();

    fireEvent.click(screen.getByRole("button", { name: "Log drinks" }));

    const panel = screen.getByRole("dialog", { name: "Log day" });
    expect(
      within(panel).getByRole("button", { name: "Remove one Water" }),
    ).toBeInTheDocument();
    expect(panel).toContainElement(document.activeElement as HTMLElement);
    expect(
      within(panel).getByRole("region", { name: "Drinks" }),
    ).toContainElement(document.activeElement as HTMLElement);
  });
});

describe("a failed load", () => {
  it("shows an alert and loads again on retry", async () => {
    api.offline = true;
    renderToday();

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Couldn't load this day");
    expect(screen.getByRole("button", { name: "Log day" })).toBeDisabled();

    api.offline = false;
    fireEvent.click(within(alert).getByRole("button", { name: "Retry" }));

    await findDayCards();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Log day" })).toBeEnabled();
  });
});

describe("the week recap", () => {
  const BEER = { type: "beer", quantity: 1 } as const;

  function fillTwoWeeks(): void {
    api.setDay("2025-11-17", { weightKg: 111.5 });
    api.setDay("2026-11-02", {
      weightKg: 103.6,
      drinks: [{ ...BEER, quantity: 4 }],
    });
    api.setDay("2026-11-07", { drinks: [{ ...BEER, quantity: 6 }] });
    api.setDay("2026-11-09", {
      weightKg: 103.4,
      drinks: [{ ...BEER, quantity: 2 }],
    });
    api.setDay(TODAY, { weightKg: 103, drinks: [BEER] });
    api.setGoals({
      weeklyDrinkLimit: 7,
      weeklyAlcoholFreeDays: 5,
      targetWeightKg: 80,
      weeklyWeightChangeKg: -0.5,
    });
  }

  it("shows the weight journey and the alcohol of the week as progress bars, one figure and one line each", async () => {
    fillTwoWeeks();
    renderToday();
    await findDayCards();
    const recap = weekRecap();

    await waitFor(() => {
      expect(
        within(recap).getByRole("progressbar", { name: "Weight journey" }),
      ).toHaveAttribute("aria-valuetext", "8.5 kg lost of 31.5");
    });
    expect(within(recap).getByText("23 kg to go")).toBeInTheDocument();
    expect(recap).not.toHaveTextContent(/→|%/);
    const alcohol = within(recap).getByRole("progressbar", {
      name: "Alcohol this week",
    });
    expect(alcohol).toHaveAttribute("aria-valuetext", "3 of 7 max");
    expect(alcohol).toHaveAttribute("aria-valuenow", "43");
    expect(alcohol.firstElementChild).toHaveAttribute("data-tone", "default");
    expect(
      within(recap).getByText("0 of 5 alcohol-free days"),
    ).toBeInTheDocument();
    expect(recap).not.toHaveTextContent(/of beer|Fewer drinks/);
    expect(recap.querySelector("[data-delta]")).toBeNull();
    expect(kpi("Alcohol this week")).toHaveTextContent(
      "3drinks1 fewer than last week0 of 5 alcohol-free days",
    );
  });

  it("never words the alcohol of the week as an allowance", async () => {
    fillTwoWeeks();
    renderToday();
    await findDayCards();
    const recap = weekRecap();
    const alcohol = await within(recap).findByRole("progressbar", {
      name: "Alcohol this week",
    });
    await waitFor(() => {
      expect(alcohol).toHaveAttribute("aria-valuetext", "3 of 7 max");
    });

    expect(alcohol.parentElement).not.toHaveTextContent(/left/i);
    expect(kpi("Alcohol this week")).not.toHaveTextContent(/left/i);
    expect(
      within(recap).getByRole("progressbar", {
        name: "Alcohol energy",
      }).parentElement,
    ).not.toHaveTextContent(/left/i);
    expect(document.body).not.toHaveTextContent(/(units?|drinks?) left/i);
  });

  it("states an alcohol-free week so far as plain text in the KPI, and only figures in the recap", async () => {
    api.setDay("2026-11-09", { weightKg: 103.4 });
    api.setDay(TODAY, {
      weightKg: 103,
      drinks: [{ type: "water", quantity: 4 }],
    });
    api.setGoals({ weeklyDrinkLimit: 7, weeklyAlcoholFreeDays: 2 });
    renderToday();
    await findDayCards();

    expect(
      await within(weekRecap()).findByText("2 of 2 alcohol-free days"),
    ).toBeInTheDocument();
    expect(weekRecap()).not.toHaveTextContent(/so far/);
    expect(weekRecap().querySelector("[data-direction]")).toBeNull();
    expect(kpi("Alcohol this week")).toHaveTextContent(
      "0drinksAlcohol-free so far2 of 2 alcohol-free days",
    );
    expect(
      within(kpi("Alcohol this week")).getByText("Alcohol-free so far"),
    ).not.toHaveAttribute("data-direction");
  });

  it("states a complete alcohol-free week in the KPI of a past week, and nothing more in the recap", async () => {
    api.setDay("2026-10-20", { drinks: [BEER] });
    api.setDay("2026-10-28", { weightKg: 104 });
    api.setDay("2026-11-04", { weightKg: 103.6 });
    api.setGoals({ weeklyDrinkLimit: 7 });
    renderToday();
    await findDayCards();

    fireEvent.change(screen.getByLabelText("Jump to a day"), {
      target: { value: "2026-11-04" },
    });

    const recap = await screen.findByRole("region", { name: "Week 45" });
    await waitFor(() => {
      expect(kpi("Alcohol in Week 45")).toHaveTextContent(
        "0drinksAlcohol-free week1 alcohol-free day",
      );
    });
    expect(
      within(recap).getByRole("progressbar", { name: "Alcohol in Week 45" }),
    ).toHaveAttribute("aria-valuetext", "0 of 7 max");
    expect(recap).not.toHaveTextContent(/in a row|Alcohol-free week/);
  });

  it("holds four bars without a card around them and no longer the four-cell strip", async () => {
    fillTwoWeeks();
    renderToday();
    await findDayCards();
    const recap = weekRecap();

    await waitFor(() => {
      expect(
        within(recap)
          .getAllByRole("progressbar")
          .map((bar) => bar.getAttribute("aria-valuetext")),
      ).toEqual(["8.5 kg lost of 31.5", "0 km", "3 of 7 max", "645 kcal"]);
    });
    expect(recap).toHaveAttribute("data-surface", "plain");
    expect(
      within(recap).queryByLabelText("This week against last week"),
    ).not.toBeInTheDocument();
    for (const cell of ["Weight change", "Logged days"]) {
      expect(within(recap).queryByText(cell)).not.toBeInTheDocument();
    }
  });

  it("fills the alcohol energy against the same days of last week, with its weight under the bar", async () => {
    fillTwoWeeks();
    renderToday();
    await findDayCards();
    const recap = weekRecap();

    const energy = await within(recap).findByRole("progressbar", {
      name: "Alcohol energy",
    });
    await waitFor(() => {
      expect(energy).toHaveAttribute("aria-valuetext", "645 kcal");
    });
    expect(energy).toHaveAttribute("aria-valuenow", "75");
    expect(energy.firstElementChild).toHaveAttribute("data-tone", "default");
    expect(within(recap).getByText("≈ 0.08 kg")).toBeInTheDocument();
    expect(recap).not.toHaveTextContent(/vs |Water instead|this month/);
    expect(
      api.requestsTo("GET", `/api/drink-statistics/${TODAY}`),
    ).toHaveLength(0);
  });

  it("covers Monday to the selected day and names that range alone", async () => {
    fillTwoWeeks();
    renderToday();
    await findDayCards();
    const recap = weekRecap();

    expect(await within(recap).findByText("Mon–Wed")).toBeInTheDocument();
    expect(recap).not.toHaveTextContent(/vs last week|compared/);
    await waitFor(() => {
      expect(kpi("Weight")).toHaveTextContent("103kg0.6 kg this week");
    });
    expect(within(kpi("Weight")).getByText("0.6 kg")).toHaveAttribute(
      "data-direction",
      "positive",
    );
    expect(kpi("Streak")).toHaveTextContent("2 days logged this week");
    expect(api.requestsTo("GET", "/api/weeks/2026-W46").at(-1)?.query).toBe(
      `through=${TODAY}`,
    );
  });

  it("follows the selected day inside the week", async () => {
    fillTwoWeeks();
    renderToday();
    await findDayCards();

    fireEvent.click(screen.getByRole("button", { name: "Previous day" }));

    expect(await within(weekRecap()).findByText("Mon–Tue")).toBeInTheDocument();
    expect(api.requestsTo("GET", "/api/weeks/2026-W46").at(-1)?.query).toBe(
      `through=${YESTERDAY}`,
    );
  });

  it("shows a complete past week over its max with a red number and a bar in ink", async () => {
    fillTwoWeeks();
    renderToday();
    await findDayCards();

    fireEvent.change(screen.getByLabelText("Jump to a day"), {
      target: { value: "2026-11-04" },
    });

    const recap = await screen.findByRole("region", { name: "Week 45" });
    expect(await within(recap).findByText("Mon–Sun")).toBeInTheDocument();
    expect(recap).not.toHaveTextContent(/vs Week 44/);
    const alcohol = await within(recap).findByRole("progressbar", {
      name: "Alcohol in Week 45",
    });
    await waitFor(() => {
      expect(alcohol).toHaveAttribute("aria-valuetext", "10 of 7 max");
    });
    expect(alcohol.firstElementChild).toHaveAttribute("data-tone", "default");
    expect(
      within(recap).getByText("10").closest("[data-tone]"),
    ).toHaveAttribute("data-tone", "negative");
    expect(within(recap).getByText("of 7 max")).toBeInTheDocument();
    expect(recap).not.toHaveTextContent(/over your max/);
    expect(kpi("Streak")).toHaveTextContent("2 days logged in Week 45");
  });

  it("names the week everywhere when a past week is selected", async () => {
    fillTwoWeeks();
    renderToday();
    await findDayCards();
    await waitFor(() => {
      expect(kpi("Weight")).toHaveTextContent("103kg0.6 kg this week");
    });
    expect(kpi("Streak")).toHaveTextContent("2 days logged this week");

    fireEvent.change(screen.getByLabelText("Jump to a day"), {
      target: { value: "2026-11-02" },
    });
    await screen.findByRole("heading", { level: 1, name: "Mon 2 Nov" });

    await waitFor(() => {
      expect(kpi("Weight")).toHaveTextContent("103.6kg7.9 kg in Week 45");
    });
    expect(kpi("Streak")).toHaveTextContent("2 days logged in Week 45");
    expect(kpi("Alcohol in Week 45")).toHaveTextContent("10drinks");
    const recap = weekRecap("Week 45");
    expect(
      within(recap).getByRole("heading", { level: 2, name: "Week 45" }),
    ).toBeInTheDocument();
    expect(
      within(recap)
        .getAllByRole("progressbar")
        .map(
          (bar) =>
            document.getElementById(bar.getAttribute("aria-labelledby") ?? "")
              ?.textContent,
        ),
    ).toEqual([
      "Weight journey",
      "Running in Week 45",
      "Alcohol in Week 45",
      "Alcohol energy in Week 45",
    ]);
    expect(
      screen.queryByRole("region", { name: "This week" }),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Go to today" }));

    await waitFor(() => {
      expect(kpi("Weight")).toHaveTextContent("103kg0.6 kg this week");
    });
  });

  it("fills the alcohol energy bar in ink, never in red, when this week passes the same days of last week", async () => {
    fillTwoWeeks();
    api.setDay(YESTERDAY, { drinks: [{ ...BEER, quantity: 3 }] });
    renderToday();
    await findDayCards();

    const energy = await within(weekRecap()).findByRole("progressbar", {
      name: "Alcohol energy",
    });
    await waitFor(() => {
      expect(energy).toHaveAttribute("aria-valuenow", "100");
    });
    expect(energy.firstElementChild).toHaveAttribute("data-tone", "default");
  });

  it("says what is missing before any goal or weight", async () => {
    renderToday();
    await findDayCards();
    const recap = weekRecap();

    expect(
      await within(recap).findByText("No weight logged"),
    ).toBeInTheDocument();
    expect(
      await within(recap).findByText("0 alcohol-free days"),
    ).toBeInTheDocument();
    expect(within(recap).getByText("No run yet")).toBeInTheDocument();
    expect(recap).not.toHaveTextContent(/No max set|Nothing on the same days/);
  });

  it("opens the goals panel from its link", async () => {
    renderToday();
    await findDayCards();

    fireEvent.click(
      within(weekRecap()).getByRole("button", { name: "Edit goals" }),
    );

    const panel = screen.getByRole("dialog", { name: "Goals" });
    expect(
      await within(panel).findByLabelText("Weekly drink max"),
    ).toBeInTheDocument();
  });
});
