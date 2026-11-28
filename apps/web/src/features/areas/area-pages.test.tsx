import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
  type RenderResult,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FakeApi } from "../../../test/fake-api";
import { setViewportWidth, WIDE_VIEWPORT_WIDTH } from "../../../test/viewport";
import { garminNight, garminRun } from "../../../test/fake-garmin-api";
import {
  CORRIDOR_POINTS,
  PLAN,
  planStatus,
  planTrend,
} from "../../../test/weight-plan-fixtures";
import type { DrinkStatisticsResponse } from "@lifeos/contracts";
import { addDays, createDataClient, DataProvider } from "../../data";
import type { AreaName } from "../../style";
import { GoalsPanelProvider } from "../goals/GoalsPanelProvider";
import { AreaPage } from "./AreaPage";

const TODAY = "2026-11-11";
const FULL_HD_WIDTH = 1920;

let fake: FakeApi;

function renderArea(
  area: Exclude<AreaName, "learning" | "gym">,
  now?: () => Date,
  onEditLastDrink?: (day: string) => void,
): RenderResult {
  return render(
    <DataProvider client={createDataClient({ retries: 0 })}>
      <GoalsPanelProvider>
        <AreaPage
          area={area}
          {...(now === undefined ? {} : { now })}
          {...(onEditLastDrink === undefined ? {} : { onEditLastDrink })}
        />
      </GoalsPanelProvider>
    </DataProvider>,
  );
}

function beer(quantity: number) {
  return {
    type: "beer",
    sizeMl: 500,
    quantity,
    abvPercent: 5,
  } as const;
}

beforeEach(() => {
  fake = new FakeApi(TODAY);
  fake.install();
});

afterEach(() => {
  vi.unstubAllGlobals();
  setViewportWidth(WIDE_VIEWPORT_WIDTH);
});

describe("the Body page", () => {
  beforeEach(() => {
    fake.setGoals({
      planStartDate: PLAN.startDate,
      planStartWeightKg: PLAN.startWeightKg,
      targetWeightKg: PLAN.targetWeightKg,
      targetWeightDate: PLAN.targetDate,
    });
    fake.corridor = {
      plan: { ...PLAN },
      headline: { code: "on_track", tone: "positive" },
      points: CORRIDOR_POINTS,
      status: planStatus(),
      corridorToday: { date: TODAY, fastKg: 91.84, slowKg: 96.62 },
      trend: planTrend(),
    };
    fake.setDay("2026-06-02", { weightKg: 100.8 });
    fake.setDay("2026-09-15", { weightKg: 96.3 });
    fake.setDay("2026-11-04", { weightKg: 94.6 });
    fake.setDay(TODAY, { weightKg: 94.2 });
  });

  it("shows the latest weight and its change in the header", async () => {
    renderArea("body");
    expect(
      screen.getByRole("heading", { level: 1, name: "Body" }),
    ).toBeInTheDocument();
    const header = screen.getByTestId("page-header");
    expect(await within(header).findByText("94.2 kg")).toBeInTheDocument();
    expect(within(header).getByText("−0.4 kg")).toBeInTheDocument();
    expect(within(header).getByText("since Wed 4 Nov")).toBeInTheDocument();
  });

  it("writes the change in the header as plain text, without a badge", async () => {
    renderArea("body");
    const header = screen.getByTestId("page-header");
    const change = await within(header).findByText("−0.4 kg");
    expect(change.closest('[data-delta="text"]')).not.toBeNull();
    expect(change).toHaveAttribute("data-direction", "positive");
    expect(header.querySelector('[data-delta="badge"]')).toBeNull();
    expect(document.querySelector('[data-delta="badge"]')).toBeNull();
  });

  it("opens on All at every load, the other periods staying available", async () => {
    const first = renderArea("body");
    const chart = await screen.findByRole("figure", { name: "Weight" });
    await within(chart).findByRole("slider");
    expect(within(chart).getByRole("radio", { name: "All" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    expect(
      within(chart)
        .getAllByRole("radio")
        .map((option) => option.textContent),
    ).toEqual(["30D", "90D", "1Y", "All"]);
    fireEvent.click(within(chart).getByRole("radio", { name: "30D" }));
    first.unmount();

    renderArea("body");
    const reloaded = await screen.findByRole("figure", { name: "Weight" });
    expect(
      within(reloaded).getByRole("radio", { name: "All" }),
    ).toHaveAttribute("aria-checked", "true");
  });

  it("draws the weight chart with the corridor over the whole history", async () => {
    renderArea("body");
    const chart = await screen.findByRole("figure", { name: "Weight" });
    await within(chart).findByRole("slider");
    expect(chart).toHaveTextContent(
      "4 weights between Mon 1 Jun 2026 and Tue 1 Jun 2027",
    );
    expect(chart).toHaveTextContent(
      "The corridor runs from 101 kg on Mon 1 Jun 2026 to 80 kg on Tue 1 Jun 2027.",
    );
    expect(fake.requestsTo("GET", "/api/weights")[0]?.query).toBe(
      "from=2016-11-11&to=2026-11-11",
    );
  });

  it("switches the period", async () => {
    renderArea("body");
    const chart = await screen.findByRole("figure", { name: "Weight" });
    await within(chart).findByRole("slider");
    fireEvent.click(within(chart).getByRole("radio", { name: "30D" }));
    expect(chart).toHaveTextContent(
      "2 weights between Tue 13 Oct 2026 and Wed 11 Nov 2026",
    );
    fireEvent.click(within(chart).getByRole("radio", { name: "All" }));
    expect(chart).toHaveTextContent(
      "4 weights between Mon 1 Jun 2026 and Tue 1 Jun 2027",
    );
  });

  it("puts the chart first at the tall size on a wide screen, then the status strip", async () => {
    setViewportWidth(FULL_HD_WIDTH);
    renderArea("body");
    const chart = await screen.findByRole("figure", { name: "Weight" });
    const status = screen.getByRole("region", { name: "Status" });
    expect(chart.parentElement).toBe(status.parentElement);
    expect(chart.nextElementSibling).toBe(status);
    expect(chart.querySelector('[data-size="xl"]')).not.toBeNull();
  });

  it("keeps the regular chart height below the wide width", async () => {
    renderArea("body");
    const chart = await screen.findByRole("figure", { name: "Weight" });
    expect(chart.querySelector('[data-size="xl"]')).toBeNull();
    expect(chart.querySelector('[data-size="lg"]')).not.toBeNull();
  });

  it("lists the status first, then the five figures, as one strip", async () => {
    renderArea("body");
    const status = screen.getByRole("region", { name: "Status" });
    await within(status).findByText("On track");
    expect(
      within(status)
        .getAllByRole("term")
        .map((label) => label.textContent),
    ).toEqual([
      "Status",
      "Current pace",
      "Needed pace",
      "Projected arrival",
      "Remaining",
      "Corridor today",
    ]);
  });

  it("shows the headline with its tone, the paces, the arrival and the corridor of today", async () => {
    renderArea("body");
    const status = screen.getByRole("region", { name: "Status" });
    const headline = await within(status).findByText("On track");
    expect(headline).toHaveAttribute("data-tone", "positive");
    expect(status).toHaveTextContent("Current pace−0.85 kg/week");
    expect(status).toHaveTextContent("Needed pace−0.47 kg/week");
    expect(status).toHaveTextContent(
      "Projected arrivalApr 2027 · 5 weeks early",
    );
    expect(status).toHaveTextContent("Remaining14.2 kg");
    expect(status).toHaveTextContent("Corridor today91.8–96.6 kg");
  });

  it("moves day by day on 90D and reads No weigh-in on a day without a weight", async () => {
    renderArea("body");
    const chart = await screen.findByRole("figure", { name: "Weight" });
    await within(chart).findByRole("slider");
    fireEvent.click(within(chart).getByRole("radio", { name: "90D" }));
    const reader = within(chart).getByRole("slider");
    expect(reader).toHaveAttribute("aria-valuemax", "90");
    fireEvent.focus(reader);
    fireEvent.keyDown(reader, { key: "ArrowLeft" });
    expect(reader).toHaveAttribute(
      "aria-valuetext",
      "Tue 10 Nov 2026: No weigh-in",
    );
    expect(within(chart).getByText("No weigh-in")).toBeInTheDocument();
  });

  it("draws the projection in 1Y and All, not in 90D", async () => {
    renderArea("body");
    const chart = await screen.findByRole("figure", { name: "Weight" });
    await within(chart).findByRole("slider");
    expect(
      chart.querySelector('[data-part="line"][data-tone="projection"]'),
    ).not.toBeNull();
    fireEvent.click(within(chart).getByRole("radio", { name: "90D" }));
    expect(
      chart.querySelector('[data-part="line"][data-tone="projection"]'),
    ).toBeNull();
    fireEvent.click(within(chart).getByRole("radio", { name: "1Y" }));
    expect(
      chart.querySelector('[data-part="line"][data-tone="projection"]'),
    ).not.toBeNull();
    expect(chart).toHaveTextContent(
      "the projection reaches the target in Apr 2027",
    );
  });

  it("opens the goals panel", async () => {
    renderArea("body");
    fireEvent.click(screen.getByRole("button", { name: "Edit goals" }));
    expect(
      await screen.findByRole("dialog", { name: "Goals" }),
    ).toBeInTheDocument();
  });

  it("asks for a weight plan when it is incomplete", async () => {
    fake.corridor = { plan: null, points: [], status: null };
    renderArea("body");
    const status = screen.getByRole("region", { name: "Status" });
    expect(
      await within(status).findByText("No weight plan"),
    ).toBeInTheDocument();
    fireEvent.click(
      within(status).getByRole("button", { name: "Set a weight plan" }),
    );
    expect(
      await screen.findByRole("dialog", { name: "Goals" }),
    ).toBeInTheDocument();
  });

  it("shows the hatched surface with fewer than two weights in the period", async () => {
    fake.setDay("2026-11-04", {});
    renderArea("body");
    const chart = await screen.findByRole("figure", { name: "Weight" });
    await within(chart).findByRole("slider");
    fireEvent.click(within(chart).getByRole("radio", { name: "30D" }));
    expect(
      within(chart).getByText(
        "Log two weights in this period to see the curve",
      ),
    ).toBeInTheDocument();
    expect(within(chart).queryByRole("slider")).toBeNull();
  });
});

describe("the Drinks page", () => {
  beforeEach(() => {
    fake.setGoals({ weeklyDrinkLimit: 7, weeklyAlcoholFreeDays: 5 });
    fake.setDay("2026-11-02", {
      drinks: [beer(3), { type: "water", quantity: 4 }],
    });
    fake.setDay(TODAY, {
      drinks: [beer(1), { type: "coffee", quantity: 2 }],
    });
  });

  it("asks for the last 12 weeks and the last 30 days", async () => {
    renderArea("drinks");
    await screen.findAllByRole("slider");
    expect(fake.requestsTo("GET", "/api/weeks")[0]?.query).toBe(
      "from=2026-W35&to=2026-W46",
    );
    expect(fake.requestsTo("GET", "/api/days")[0]?.query).toBe(
      "from=2026-10-13&to=2026-11-11",
    );
  });

  it("draws drinks, alcohol-free days and alcohol energy per week, water and coffee per day, each naming its range", async () => {
    renderArea("drinks");
    for (const name of [
      "Alcoholic drinks per week · last 12 weeks",
      "Alcohol-free days per week · last 12 weeks",
      "Alcohol energy per week · last 12 weeks",
      "Water per day · last 30 days",
      "Coffee per day · last 30 days",
    ]) {
      const chart = await screen.findByRole("figure", { name });
      expect(await within(chart).findByRole("slider")).toBeInTheDocument();
    }
    const drinks = screen.getByRole("figure", {
      name: "Alcoholic drinks per week · last 12 weeks",
    });
    await waitFor(() => {
      expect(drinks).toHaveTextContent("Max 7");
    });
    expect(drinks).toHaveTextContent(
      "The weekly max is 7 drinks; 0 of these weeks went over it.",
    );
    const alcoholFree = screen.getByRole("figure", {
      name: "Alcohol-free days per week · last 12 weeks",
    });
    expect(alcoholFree).toHaveTextContent("Target 5");
    expect(alcoholFree).toHaveTextContent(
      "The weekly target is 5 days; 0 of these weeks reached it.",
    );
    expect(
      screen.getByRole("figure", {
        name: "Alcohol energy per week · last 12 weeks",
      }),
    ).toHaveTextContent("This week 215 kcal · 0.03 kg.");
  });

  it("puts the drinks first, the three weekly charts at one height, with the beer volume and the kg equivalent in the tooltips", async () => {
    renderArea("drinks");
    const figures = await screen.findAllByRole("figure");
    expect(figures[0]).toHaveAccessibleName(
      "Alcoholic drinks per week · last 12 weeks",
    );
    const plots = figures.map((figure) =>
      figure.querySelector("[data-size]")?.getAttribute("data-size"),
    );
    expect(plots).toEqual(["md", "md", "md", "sm", "sm"]);
    const drinks = screen.getByRole("figure", {
      name: "Alcoholic drinks per week · last 12 weeks",
    });
    fireEvent.focus(await within(drinks).findByRole("slider"));
    expect(
      within(drinks).getByText("1 drink · 50 cl of beer"),
    ).toBeInTheDocument();
    const energy = screen.getByRole("figure", {
      name: "Alcohol energy per week · last 12 weeks",
    });
    const reader = await within(energy).findByRole("slider");
    fireEvent.focus(reader);
    expect(within(energy).getByText("215 kcal · 0.03 kg")).toBeInTheDocument();
  });

  it("never shows units as a main figure, nor an allowance", async () => {
    renderArea("drinks");
    await screen.findAllByRole("slider");
    const page = document.body;

    expect(page).not.toHaveTextContent(/left/i);
    expect(page.textContent.match(/units?/g)).toEqual(["units"]);
    expect(page).toHaveTextContent("≈ 0 standard units");
  });

  function monthStatistics(): DrinkStatisticsResponse {
    return {
      date: TODAY,
      lastAlcoholicDrink: { date: TODAY, daysSince: 0 },
      month: {
        from: "2026-11-01",
        to: TODAY,
        loggedDays: 2,
        alcoholFreeDays: 0,
        alcoholicDrinks: 4,
        alcoholUnits: 7.89,
        alcoholicKcal: 860,
        alcoholicBodyWeightKg: 0.111688,
        sugaryKcal: 279.84,
        sugaryBodyWeightKg: 0.036343,
      },
      previousMonth: {
        from: "2026-10-01",
        to: "2026-10-11",
        alcoholicDrinks: 5,
        alcoholUnits: 10,
      },
      changes: {
        alcoholicDrinks: -1,
        alcoholicDrinksFraction: -0.2,
        alcoholUnits: -2.11,
        alcoholUnitsFraction: -0.211,
      },
      beerSinceNewYear: {
        from: "2026-01-01",
        to: TODAY,
        kcal: 16_340,
        bodyWeightKg: 2.122078,
      },
      weightImpact: {
        monthKg: 0.1,
        withoutAlcohol: { actualChangeKg: -0.9, withoutAlcoholChangeKg: -1 },
        nextMonth: { kg: 0.4, days: 31 },
      },
    };
  }

  function cardTexts(pair: string): (string | null)[] {
    return within(screen.getByTestId(pair))
      .getAllByRole("article")
      .map((card) => card.textContent);
  }

  it("sets two cards beside each weekly chart: the timer and the month figures", async () => {
    fake.drinkStatistics = monthStatistics();
    fake.alcoholFreeStretch = {
      state: "counting",
      currentStretchStart: "2026-11-09T19:00:00.000Z",
      countedFrom: "last_drink",
      lastDrinkDay: "2026-11-09",
      longestStretch: {
        start: "2026-10-01T20:00:00.000Z",
        end: "2026-10-16T21:00:00.000Z",
      },
    };
    renderArea("drinks", () => new Date("2026-11-11T12:00:00.000Z"));
    expect(await screen.findByText("0.11 kg of body weight")).toBeVisible();
    expect(
      fake.requestsTo("GET", `/api/drink-statistics/${TODAY}`),
    ).toHaveLength(1);

    const timerCard = screen.getByRole("article", {
      name: "Alcohol-free stretch",
    });
    const timer = await within(timerCard).findByRole("timer");
    expect(timer).toHaveAccessibleName("1 d 17 h 00 min");
    expect(timer).toHaveAttribute("data-size", "compact");
    expect(timerCard).toHaveTextContent("Alcohol-free for");
    expect(timerCard).toHaveTextContent("Longest stretch 15 d 1 h");
    expect(timerCard).toHaveTextContent("1 to 16 Oct");

    expect(cardTexts("cards-beside-drinks")[1]).toBe(
      "Alcohol this month4drinks−1 drink · −20 % 5 drinks by 11 Oct · ≈ 7.9 standard units",
    );
    expect(cardTexts("cards-beside-alcohol-free-days")).toEqual([
      "Alcohol-free days this month0daysof 2 days logged",
      "Impact on weightAlcohol this month: 0.1 kgWithout it: −1.0 kg instead of −0.9 kgAt this pace: +0.4 kg next month",
    ]);
    expect(cardTexts("cards-beside-alcohol-energy")).toEqual([
      "Alcohol energy this month860kcal0.11 kg of body weight",
      "Sugary drinks this month280kcal0.04 kg of body weight · soda",
    ]);
  });

  it("offers to edit the last drink under the timer, on the log day of that drink", async () => {
    const onEditLastDrink = vi.fn();
    fake.drinkStatistics = monthStatistics();
    fake.alcoholFreeStretch = {
      state: "counting",
      currentStretchStart: "2026-11-10T00:30:00.000Z",
      countedFrom: "last_drink",
      lastDrinkDay: "2026-11-09",
      longestStretch: { start: "2026-11-10T00:30:00.000Z", end: null },
    };
    renderArea(
      "drinks",
      () => new Date("2026-11-11T12:00:00.000Z"),
      onEditLastDrink,
    );
    const timerCard = screen.getByRole("article", {
      name: "Alcohol-free stretch",
    });

    fireEvent.click(
      await within(timerCard).findByRole("button", { name: "Edit last drink" }),
    );

    expect(onEditLastDrink).toHaveBeenCalledExactlyOnceWith("2026-11-09");
  });

  it("has no link to the last drink while none is logged", async () => {
    fake.drinkStatistics = monthStatistics();
    renderArea("drinks", undefined, vi.fn());
    const timerCard = screen.getByRole("article", {
      name: "Alcohol-free stretch",
    });
    await within(timerCard).findByText("No drink logged yet");

    expect(
      within(timerCard).queryByRole("button", { name: "Edit last drink" }),
    ).not.toBeInTheDocument();
  });

  it("follows each chart with its two cards, under one heading per column", async () => {
    fake.drinkStatistics = monthStatistics();
    renderArea("drinks");
    await screen.findAllByRole("slider");
    const grid = screen.getByTestId("cards-beside-drinks").parentElement;
    expect(
      [...(grid?.children ?? [])].map(
        (child) =>
          child.getAttribute("data-testid") ??
          child.querySelector("figure")?.getAttribute("aria-labelledby") ??
          child.textContent,
      ),
    ).toEqual([
      "Last 12 weeks",
      expect.any(String),
      "This month",
      "cards-beside-drinks",
      expect.any(String),
      "cards-beside-alcohol-free-days",
      expect.any(String),
      "cards-beside-alcohol-energy",
    ]);
    expect(
      screen
        .getAllByRole("heading", { level: 2 })
        .map((heading) => heading.textContent),
    ).toEqual(["Last 12 weeks", "This month", "Last 30 days"]);
    expect(
      within(screen.getByRole("region", { name: "Last 30 days" }))
        .getAllByRole("figure")
        .map((figure) => figure.getAttribute("aria-labelledby")),
    ).toHaveLength(2);
  });

  it("shows the change of the month as plain text, without a badge or an explanatory sentence", async () => {
    fake.drinkStatistics = monthStatistics();
    renderArea("drinks");
    const change = await screen.findByText("−1 drink · −20 %");
    expect(change.closest('[data-delta="text"]')).not.toBeNull();
    expect(change).toHaveAttribute("data-direction", "positive");
    expect(document.querySelector('[data-delta="badge"]')).toBeNull();
    expect(document.body).not.toHaveTextContent(
      /would have saved|Beer since|Since the last drink/,
    );
  });

  it("colours the projection only when it is above zero", async () => {
    fake.drinkStatistics = monthStatistics();
    renderArea("drinks");
    const projection = await screen.findByText("+0.4 kg");
    expect(projection).toHaveAttribute("data-tone", "negative");
    expect(screen.getByText("0.1 kg")).not.toHaveAttribute("data-tone");
    expect(screen.getByText("−1.0 kg")).not.toHaveAttribute("data-tone");
  });

  it("says when no drink was logged yet, and leaves out the lines it cannot compute", async () => {
    fake.alcoholFreeStretch = { state: "no_data" };
    renderArea("drinks");
    const timerCard = screen.getByRole("article", {
      name: "Alcohol-free stretch",
    });
    expect(
      await within(timerCard).findByText("No drink logged yet"),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(cardTexts("cards-beside-alcohol-free-days")[1]).toBe(
        "Impact on weightAlcohol this month: 0.0 kg",
      );
    });
  });
});

describe("the Social page", () => {
  function fillOutings(): void {
    fake.setDay("2026-08-20", {
      outings: [{ description: "Barbecue", people: ["Paul"] }],
    });
    fake.setDay("2026-10-30", {
      outings: [{ description: "Concert", start: "20:00", people: ["Sarah"] }],
    });
    fake.setDay("2026-11-07", {
      outings: [
        {
          description: "Shopping at Rive Gauche",
          start: "13:00",
          end: "16:00",
          people: ["Romain"],
        },
        {
          description: "Birthday at Lea's",
          start: "22:00",
          end: "02:30",
          people: ["Romain", "Sarah"],
        },
      ],
    });
    fake.setDay("2026-11-08", { mood: 4 });
    fake.setDay("2026-11-10", {
      outings: [{ description: "Bar", people: ["Romain"] }],
    });
  }

  it("lists the outings of the last 90 days, newest first, several a day", async () => {
    fillOutings();
    renderArea("social");
    const list = await screen.findByRole("list", { name: "Outings" });
    expect(
      within(list)
        .getAllByRole("listitem")
        .map((row) => row.textContent),
    ).toEqual([
      "Tue 10 NovBarwith Romain",
      "Sat 7 NovShopping at Rive Gauche13:00–16:00 · with Romain",
      "Sat 7 NovBirthday at Lea's22:00–02:30, ends next day · with Romain, Sarah",
      "Fri 30 OctConcertfrom 20:00 · with Sarah",
      "Thu 20 AugBarbecuewith Paul",
    ]);
    expect(
      screen.getByRole("heading", { level: 2, name: "Outings · last 90 days" }),
    ).toBeInTheDocument();
    expect(fake.requestsTo("GET", "/api/days")[0]?.query).toBe(
      "from=2026-08-14&to=2026-11-11",
    );
  });

  it("lists the people seen in the last 30 days with their number of outings, most seen first", async () => {
    fillOutings();
    renderArea("social");
    const people = await screen.findByRole("list", { name: "People seen" });
    expect(
      within(people)
        .getAllByRole("listitem")
        .map((row) => row.textContent),
    ).toEqual(["Romain · 3", "Sarah · 2"]);
    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "People seen · last 30 days",
      }),
    ).toBeInTheDocument();
    expect(
      screen
        .getAllByRole("heading", { level: 2 })
        .map((heading) => heading.textContent),
    ).toEqual(["People seen · last 30 days", "Outings · last 90 days"]);
    expect(fake.requestsTo("GET", "/api/people/seen")[0]?.query).toBe("");
  });

  it("says when there was no outing and nobody was noted", async () => {
    renderArea("social");
    expect(
      await screen.findByText("No outing in the last 90 days"),
    ).toBeInTheDocument();
    expect(
      await screen.findByText("Nobody noted in the last 30 days"),
    ).toBeInTheDocument();
    expect(screen.queryByRole("list", { name: "People seen" })).toBeNull();
  });

  it("offers to retry when the outings cannot be loaded", async () => {
    fake.offline = true;
    renderArea("social");
    expect(
      await screen.findByText("Couldn't load the outings"),
    ).toBeInTheDocument();
    fake.offline = false;
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    await waitFor(() => {
      expect(
        screen.queryByText("Couldn't load the outings"),
      ).not.toBeInTheDocument();
    });
  });
});

describe("the Garmin pages", () => {
  it.each([
    ["sleep", "Sleep"],
    ["activity", "Activity"],
    ["heart", "Heart"],
  ] as const)(
    "shows the %s header and the hatched empty state without Garmin data",
    async (area, title) => {
      renderArea(area);
      expect(
        screen.getByRole("heading", { level: 1, name: title }),
      ).toBeInTheDocument();
      expect(
        await screen.findByText(
          "No Garmin data yet. Sync Garmin to import it.",
        ),
      ).toBeInTheDocument();
    },
  );

  function fillGarmin(): void {
    for (let offset = -89; offset <= 0; offset += 1) {
      const date = addDays(TODAY, offset);
      fake.garmin.setDay({
        date,
        steps: 8000 + offset * 10,
        restingHeartRate: 54 + (offset % 3),
        averageStress: 30,
        bodyBatteryLowest: 20,
        bodyBatteryHighest: 85,
        sleep: garminNight({ score: 70 + (offset % 10) }),
      });
    }
    fake.garmin.addActivity(garminRun(1, "2026-11-09", 8200));
    fake.garmin.addActivity(garminRun(2, "2026-11-11", 10_000));
  }

  it("shows the sleep averages and the two sleep charts", async () => {
    fillGarmin();
    renderArea("sleep");

    expect(
      await screen.findByRole("figure", { name: "Sleep score per night" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("figure", { name: "Sleep duration by stage" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("list", { name: "Sleep stages" }),
    ).toHaveTextContent("DeepREMLightAwake");
    expect(
      screen.getByRole("heading", { name: "Average score · 7 nights" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Average score · 30 nights" }),
    ).toBeInTheDocument();
  });

  it("shows the running weeks against the goal, the steps and the recent runs", async () => {
    fake.setGoals({ weeklyRunningKm: 20 });
    fillGarmin();
    renderArea("activity");

    expect(
      await screen.findByRole("figure", { name: "Running distance per week" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Goal 20 km")).toBeInTheDocument();
    expect(
      screen.getByRole("figure", { name: "Steps per day" }),
    ).toBeInTheDocument();
    const runs = screen.getByRole("list", { name: "Recent runs" });
    expect(
      within(runs)
        .getAllByRole("listitem")
        .map((row) => row.textContent),
    ).toEqual([
      "Wed 11 Nov10 km · 44 min5:22 /km · 148 bpm",
      "Mon 9 Nov8.2 km · 44 min5:22 /km · 148 bpm",
    ]);
  });

  it("shows the resting heart rate, the stress and the Body Battery", async () => {
    fillGarmin();
    renderArea("heart");

    expect(
      await screen.findByRole("figure", { name: "Resting heart rate" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("figure", { name: "Average stress per day" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("figure", { name: "Body Battery range per day" }),
    ).toBeInTheDocument();
  });
});
