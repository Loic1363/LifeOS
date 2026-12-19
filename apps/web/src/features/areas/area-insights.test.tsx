import type { ChartInsight, InsightChart } from "@lifeos/contracts";
import { render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FakeApi } from "../../../test/fake-api";
import { garminNight, garminRun } from "../../../test/fake-garmin-api";
import { addDays, createDataClient, DataProvider } from "../../data";
import type { AreaName } from "../../style";
import { GoalsPanelProvider } from "../goals/GoalsPanelProvider";
import { AreaPage } from "./AreaPage";

const TODAY = "2026-11-11";

let fake: FakeApi;

function renderArea(area: Exclude<AreaName, "learning" | "gym">): void {
  render(
    <DataProvider client={createDataClient({ retries: 0 })}>
      <GoalsPanelProvider>
        <AreaPage area={area} />
      </GoalsPanelProvider>
    </DataProvider>,
  );
}

function sentence(
  chart: InsightChart,
  figure: string,
  rest: string,
  tone: "good" | "bad" | "neutral",
  key: string,
): ChartInsight {
  return {
    chart,
    exerciseId: null,
    insight: {
      text: `${figure}${rest}`,
      parts: [
        { text: figure, figure: true },
        { text: rest, figure: false },
      ],
      tone,
      rule: "record",
      period: { kind: key.includes("W") ? "week" : "day", key },
    },
  };
}

function fillGarmin(): void {
  for (let offset = -89; offset <= 0; offset += 1) {
    fake.garmin.setDay({
      date: addDays(TODAY, offset),
      steps: 8000 + offset * 10,
      restingHeartRate: 54 + (offset % 3),
      averageStress: 30,
      bodyBatteryLowest: 20,
      bodyBatteryHighest: 85,
      sleep: garminNight({ score: 70 + (offset % 10) }),
    });
  }
  fake.garmin.addActivity(garminRun(1, "2026-11-03", 8200));
  fake.garmin.addActivity(garminRun(2, "2026-11-11", 10_000));
}

async function chartNamed(name: string): Promise<HTMLElement> {
  const figure = await screen.findByRole("figure", { name });
  await within(figure).findByRole("slider");
  return figure;
}

function sentenceOf(figure: HTMLElement): Element | null {
  return figure.querySelector('[data-part="insight"]');
}

function markersOf(figure: HTMLElement): readonly Element[] {
  return [...figure.querySelectorAll('[data-part="insight-marker"]')];
}

beforeEach(() => {
  fake = new FakeApi(TODAY);
  fake.install();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the Sleep page with insights", () => {
  beforeEach(() => {
    fillGarmin();
    fake.insights.sleep = [
      sentence(
        "sleepScore",
        "79",
        " last night, your best in 15 nights",
        "good",
        TODAY,
      ),
      sentence(
        "sleepStages",
        "5",
        " nights above your average in a row",
        "bad",
        "2026-11-10",
      ),
    ];
  });

  it("asks the sentences of the page for the log day", async () => {
    renderArea("sleep");
    await chartNamed("Sleep score per night");

    await waitFor(() => {
      expect(fake.requestsTo("GET", "/api/insights/sleep")).toHaveLength(1);
    });
    expect(fake.requestsTo("GET", "/api/insights/sleep")[0]?.query).toBe(
      `date=${TODAY}&language=en`,
    );
  });

  it("shows the sentence of each chart in its header, only the number coloured", async () => {
    renderArea("sleep");
    const score = await chartNamed("Sleep score per night");
    const stages = await chartNamed("Sleep duration by stage");

    await waitFor(() => {
      expect(sentenceOf(score)).toHaveTextContent(
        "79 last night, your best in 15 nights",
      );
    });
    expect(sentenceOf(score)).toHaveAttribute("data-tone", "good");
    expect(
      score.querySelector('[data-part="insight-figure"]'),
    ).toHaveTextContent(/^79$/);
    expect(sentenceOf(stages)).toHaveTextContent(
      "5 nights above your average in a row",
    );
    expect(sentenceOf(stages)).toHaveAttribute("data-tone", "bad");
    expect(sentenceOf(stages)?.nextElementSibling).toBe(
      within(stages).getByRole("list", { name: "Sleep stages" }),
    );
  });

  it("marks the night each sentence is about with one tick", async () => {
    renderArea("sleep");
    const score = await chartNamed("Sleep score per night");
    const stages = await chartNamed("Sleep duration by stage");

    await waitFor(() => {
      expect(markersOf(score)).toHaveLength(1);
    });
    expect(markersOf(stages)).toHaveLength(1);
    expect(Number(markersOf(stages)[0]?.getAttribute("x1"))).toBeLessThan(
      Number(markersOf(score)[0]?.getAttribute("x1")),
    );
  });

  it("keeps the sentence and draws no marker for a night the chart does not show", async () => {
    fake.insights.sleep = [
      sentence(
        "sleepScore",
        "81",
        " on 1 Jun, your best in 40 nights",
        "good",
        "2026-06-01",
      ),
    ];
    renderArea("sleep");
    const score = await chartNamed("Sleep score per night");

    await waitFor(() => {
      expect(sentenceOf(score)).toHaveTextContent(
        "81 on 1 Jun, your best in 40 nights",
      );
    });
    expect(markersOf(score)).toEqual([]);
  });

  it("shows the charts without a sentence when a chart has none", async () => {
    fake.insights.sleep = [
      { chart: "sleepScore", exerciseId: null, insight: null },
    ];
    renderArea("sleep");
    const score = await chartNamed("Sleep score per night");

    await waitFor(() => {
      expect(fake.requestsTo("GET", "/api/insights/sleep")).toHaveLength(1);
    });
    expect(sentenceOf(score)).toBeNull();
    expect(markersOf(score)).toEqual([]);
  });

  it("shows the charts and no error when the sentences cannot be loaded", async () => {
    fake.insightsUnavailable = true;
    renderArea("sleep");
    const score = await chartNamed("Sleep score per night");

    await waitFor(() => {
      expect(fake.requestsTo("GET", "/api/insights/sleep")).toHaveLength(1);
    });
    expect(sentenceOf(score)).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.queryByText("Couldn't load the sleep data")).toBeNull();
  });
});

describe("the Activity page with insights", () => {
  it("marks a week on the running chart and a day on the steps chart", async () => {
    fillGarmin();
    fake.insights.activity = [
      sentence(
        "runningDistance",
        "8.2 km",
        " last week, your best in 6 weeks",
        "good",
        "2026-W45",
      ),
      sentence(
        "steps",
        "7,990 steps",
        " yesterday, your lowest in 9 days",
        "bad",
        "2026-11-10",
      ),
    ];
    renderArea("activity");
    const running = await chartNamed("Running distance per week");
    const steps = await chartNamed("Steps per day");

    await waitFor(() => {
      expect(sentenceOf(running)).toHaveTextContent(
        "8.2 km last week, your best in 6 weeks",
      );
    });
    expect(sentenceOf(steps)).toHaveTextContent(
      "7,990 steps yesterday, your lowest in 9 days",
    );
    expect(markersOf(running)).toHaveLength(1);
    expect(markersOf(steps)).toHaveLength(1);
  });
});

describe("the Heart page with insights", () => {
  it("rings a point of the resting heart rate and ticks the two bar charts", async () => {
    fillGarmin();
    fake.insights.heart = [
      sentence(
        "restingHeartRate",
        "52 bpm",
        " today, your lowest in 12 days",
        "good",
        TODAY,
      ),
      sentence(
        "stress",
        "41",
        " yesterday, 30-day average 28",
        "neutral",
        "2026-11-10",
      ),
      sentence(
        "bodyBattery",
        "73",
        " yesterday, your lowest in 21 days",
        "bad",
        "2026-11-10",
      ),
    ];
    renderArea("heart");
    const resting = await chartNamed("Resting heart rate");
    const stress = await chartNamed("Average stress per day");
    const battery = await chartNamed("Body Battery range per day");

    await waitFor(() => {
      expect(sentenceOf(resting)).toHaveTextContent(
        "52 bpm today, your lowest in 12 days",
      );
    });
    expect(markersOf(resting).map((marker) => marker.tagName)).toEqual([
      "circle",
    ]);
    expect(sentenceOf(stress)).toHaveAttribute("data-tone", "neutral");
    expect(markersOf(stress).map((marker) => marker.tagName)).toEqual(["line"]);
    expect(sentenceOf(battery)).toHaveTextContent(
      "73 yesterday, your lowest in 21 days",
    );
    expect(markersOf(battery)).toHaveLength(1);
  });
});

describe("the Body page with insights", () => {
  it("shows the sentence beside the period switch and rings the weigh-in", async () => {
    fake.setDay("2026-06-02", { weightKg: 100.8 });
    fake.setDay("2026-11-04", { weightKg: 94.6 });
    fake.setDay(TODAY, { weightKg: 94.2 });
    fake.insights.body = [
      sentence(
        "weight",
        "94.2 kg",
        " today, your lowest in 9 weigh-ins",
        "good",
        TODAY,
      ),
    ];
    renderArea("body");
    const weight = await chartNamed("Weight");

    await waitFor(() => {
      expect(sentenceOf(weight)).toHaveTextContent(
        "94.2 kg today, your lowest in 9 weigh-ins",
      );
    });
    expect(sentenceOf(weight)?.nextElementSibling).toBe(
      within(weight).getByRole("radiogroup", { name: "Period" }),
    );
    const [ring] = markersOf(weight);
    const latest = weight.querySelector('[data-part="latest"] circle');
    expect(ring?.tagName).toBe("circle");
    expect(ring?.getAttribute("cx")).toBe(latest?.getAttribute("cx"));
  });
});

describe("the Drinks page with insights", () => {
  it("shows a sentence on its three weekly charts and on water and coffee", async () => {
    fake.setDay("2026-11-02", {
      drinks: [
        { type: "beer", sizeMl: 500, quantity: 3, abvPercent: 5 },
        { type: "water", quantity: 4 },
      ],
    });
    fake.setDay(TODAY, { drinks: [{ type: "coffee", quantity: 2 }] });
    fake.insights.drinks = [
      sentence(
        "alcoholicDrinks",
        "3 drinks",
        " last week, your most in 4 weeks",
        "bad",
        "2026-W45",
      ),
      sentence(
        "alcoholFreeDays",
        "0 days",
        " last week, your fewest in 4 weeks",
        "bad",
        "2026-W45",
      ),
      sentence(
        "alcoholEnergy",
        "645 kcal",
        " last week, your highest in 4 weeks",
        "bad",
        "2026-W45",
      ),
      sentence(
        "water",
        "1 L",
        " on 2 Nov, your best in 9 days",
        "good",
        "2026-11-02",
      ),
      sentence(
        "coffee",
        "2 cups",
        " today, your most in 9 days",
        "neutral",
        TODAY,
      ),
    ];
    renderArea("drinks");
    const charts = await Promise.all(
      [
        "Alcoholic drinks per week · last 12 weeks",
        "Alcohol-free days per week · last 12 weeks",
        "Alcohol energy per week · last 12 weeks",
        "Water per day · last 30 days",
        "Coffee per day · last 30 days",
      ].map(chartNamed),
    );

    await waitFor(() => {
      expect(charts.map((chart) => sentenceOf(chart)?.textContent)).toEqual([
        "3 drinks last week, your most in 4 weeks",
        "0 days last week, your fewest in 4 weeks",
        "645 kcal last week, your highest in 4 weeks",
        "1 L on 2 Nov, your best in 9 days",
        "2 cups today, your most in 9 days",
      ]);
    });
    expect(charts.map((chart) => markersOf(chart).length)).toEqual([
      1, 1, 1, 1, 1,
    ]);
    expect(sentenceOf(charts[4] ?? document.body)).toHaveAttribute(
      "data-tone",
      "neutral",
    );
  });
});
