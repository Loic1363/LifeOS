import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { goalsSchema } from "@lifeos/contracts";
import { FakeApi } from "../../test/fake-api";
import {
  fillDrinks,
  fillSleep,
  renderStyled,
  STUDIO_TODAY,
} from "../../test/studio-fixtures";

interface Fact {
  readonly fact: string;
  readonly atlas: string;
  readonly studio: string;
  readonly on: string;
  readonly inBoxOf?: string;
  readonly inHeaderOf?: string;
  readonly inKeyOf?: string;
  readonly afterChoosing?: string;
}

const DRINKS_FACTS: readonly Fact[] = [
  {
    fact: "the time since the last drink",
    atlas: "Alcohol-free for: 7 d 15 h 00 min",
    studio: "Alcohol-free for: 7 d 15 h 00 min",
    on: "alcohol-free",
  },
  {
    fact: "the longest stretch",
    atlas: "Longest stretch 18 d 4 h",
    studio: "Longest stretch 18 d 4 h",
    on: "alcohol-free",
  },
  {
    fact: "the dates of the longest stretch",
    atlas: "6 to 24 Oct",
    studio: "6 to 24 Oct",
    on: "alcohol-free",
  },
  {
    fact: "the way to the last drink",
    atlas: "Edit last drink",
    studio: "Edit last drink",
    on: "overview",
  },
  {
    fact: "the drinks of the month",
    atlas: "Alcohol this month6drinks",
    studio: "Drinks6",
    on: "drinks",
  },
  {
    fact: "the change of the month",
    atlas: "−2 drinks · −25 %",
    studio: "−2 drinks · −25 %",
    on: "drinks",
  },
  {
    fact: "the drinks of the month before",
    atlas: "8 drinks by 18 Oct",
    studio: "from 8 by 18 Oct",
    on: "drinks",
  },
  {
    fact: "the standard units",
    atlas: "≈ 11.8 standard units",
    studio: "Standard units11.8",
    on: "drinks",
  },
  {
    fact: "the alcohol-free days of the month",
    atlas: "Alcohol-free days this month14days",
    studio: "Alcohol-free days14",
    on: "alcohol-free",
  },
  {
    fact: "the logged days of the month",
    atlas: "of 17 days logged",
    studio: "of 17 days logged",
    on: "alcohol-free",
  },
  {
    fact: "the alcohol energy of the month",
    atlas: "Alcohol energy this month1,290kcal",
    studio: "Alcohol energy1,290 kcal",
    on: "energy",
  },
  {
    fact: "the body weight of that energy",
    atlas: "0.17 kg of body weight",
    studio: "0.17 kg of body weight",
    on: "energy",
  },
  {
    fact: "the sugary drinks of the month",
    atlas: "Sugary drinks this month280kcal",
    studio: "Sugary drinks280 kcal",
    on: "soda",
  },
  {
    fact: "the body weight of the sugary drinks",
    atlas: "0.04 kg of body weight",
    studio: "0.04 kg of body weight",
    on: "soda",
  },
  {
    fact: "the weight of the alcohol of the month",
    atlas: "Alcohol this month: 0.2 kg",
    studio: "Alcohol this month0.2 kg",
    on: "weight",
  },
  {
    fact: "the change without alcohol",
    atlas: "Without it: −1.1 kg instead of −0.9 kg",
    studio: "Without it−1.1 kginstead of −0.9 kg",
    on: "weight",
  },
  {
    fact: "the pace",
    atlas: "At this pace: +0.4 kg next month",
    studio: "At this pace+0.4 kgnext month",
    on: "weight",
  },
  {
    fact: "the weekly average and this week, in drinks",
    atlas: "on average 1 alcoholic drinks a week. This week 0 drinks.",
    studio:
      ": this week 0 drinks. On average 3 alcoholic drinks a week over 4 weeks.",
    on: "drinks",
  },
  {
    fact: "the weekly limit and the weeks over it",
    atlas: "The weekly max is 2 drinks; 4 of these weeks went over it.",
    studio: "The weekly max is 2 drinks; 4 of the 12 weeks shown went over it.",
    on: "drinks",
  },
  {
    fact: "the weekly average of alcohol-free days",
    atlas: "on average 2.2 alcohol-free days a week",
    studio: "On average 5.8 alcohol-free days a week over 4 weeks.",
    on: "alcohol-free",
  },
  {
    fact: "the weekly target and the weeks that reached it",
    atlas: "The weekly target is 5 days; 4 of these weeks reached it.",
    studio: "The weekly target is 5 days; 4 of the 12 weeks shown reached it.",
    on: "alcohol-free",
  },
  {
    fact: "the energy of the twelve weeks",
    atlas: "2,580 kcal · 0.34 kg from alcohol in all",
    studio: "2,580 kcal · 0.34 kg from alcohol in all",
    on: "energy",
  },
  {
    fact: "the average water",
    atlas: "on average 1.25 L of water a day",
    studio: "on average 1.26 L of water a day over 29 days.",
    on: "water",
  },
  {
    fact: "the coffee in all",
    atlas: "45 cups of coffee in all",
    studio: "45 cups of coffee in all",
    on: "coffee",
  },
  ...(
    [
      ["drinks", "3 glasses sentence of drinks"],
      ["alcohol-free", "6 free sentence of free days"],
      ["energy", "645 sentence of energy"],
      ["water", "1.5 L sentence of water"],
      ["coffee", "1 cup sentence of coffee"],
    ] as const
  ).map(([on, sentence]) => ({
    fact: `the sentence of ${on}`,
    atlas: sentence,
    studio: sentence,
    on,
  })),
];

interface Place {
  readonly on: string;
  readonly studio?: string;
}

const PLACES_IN_TABS: Readonly<Record<string, Place>> = {
  "the time since the last drink": { on: "alcohol" },
  "the longest stretch": { on: "alcohol", studio: "Longest 18 d 4 h" },
  "the dates of the longest stretch": { on: "alcohol" },
  "the way to the last drink": { on: "alcohol" },
  "the drinks of the month": { on: "alcohol", studio: "Drinks in November6" },
  "the change of the month": { on: "alcohol" },
  "the drinks of the month before": { on: "alcohol" },
  "the standard units": { on: "alcohol", studio: "11.8 standard units" },
  "the alcohol-free days of the month": { on: "alcohol" },
  "the logged days of the month": { on: "alcohol" },
  "the alcohol energy of the month": {
    on: "energy",
    studio: "Alcohol energy in November1,290 kcal",
  },
  "the body weight of that energy": { on: "energy" },
  "the sugary drinks of the month": {
    on: "energy",
    studio: "Sugary drinks this month280 kcal",
  },
  "the body weight of the sugary drinks": { on: "energy" },
  "the weight of the alcohol of the month": { on: "weight" },
  "the change without alcohol": {
    on: "weight",
    studio: "−0.9 kg lost this month−1.1 kg without alcohol",
  },
  "the pace": { on: "weight", studio: "+0.4 kg next month at this pace" },
  "the weekly average and this week, in drinks": { on: "alcohol" },
  "the weekly limit and the weeks over it": { on: "alcohol" },
  "the weekly average of alcohol-free days": { on: "alcohol" },
  "the weekly target and the weeks that reached it": { on: "alcohol" },
  "the energy of the twelve weeks": { on: "energy" },
  "the average water": { on: "water" },
  "the coffee in all": { on: "coffee" },
  "the sentence of drinks": { on: "alcohol" },
  "the sentence of alcohol-free": { on: "alcohol" },
  "the sentence of energy": { on: "energy" },
  "the sentence of water": { on: "water" },
  "the sentence of coffee": { on: "coffee" },
};

const DRINKS_FACTS_IN_TABS = DRINKS_FACTS.map(({ fact, studio }) => {
  const place = PLACES_IN_TABS[fact];
  return {
    fact,
    on: place?.on ?? "nowhere",
    studio: place?.studio ?? studio,
  };
});

const SIDEBAR_FACTS_IN_TABS: readonly Omit<Fact, "atlas">[] = [
  {
    fact: "the alcohol-free days of this week",
    on: "alcohol",
    studio: "3 this week",
  },
  {
    fact: "the way to the longest stretch",
    on: "alcohol",
    studio: "7 of 18 days",
  },
  {
    fact: "the drinks of this week against the limit",
    on: "alcohol",
    studio: "Limit 2 · 2 left",
  },
  {
    fact: "the weekly target and the weeks that reached it, in sight",
    on: "alcohol",
    studio: "Target 5 · met 4 of 12",
  },
  {
    fact: "the weekly average of drinks, in sight",
    on: "alcohol",
    studio: "Avg 3 · 4 wk",
  },
  {
    fact: "the weekly average of alcohol-free days, in sight",
    on: "alcohol",
    studio: "Avg 5.8 · 4 wk",
  },
  {
    fact: "the way to the goals",
    on: "alcohol",
    studio: "Edit goals",
  },
  {
    fact: "the day, its water and its coffee, for every day",
    on: "alcohol",
    studio: "Current stretch · 1 L of water · 1 coffee",
  },
  { fact: "the water of today", on: "water", studio: "Today1 L" },
  { fact: "the highest water", on: "water", studio: "Highest1.5 L" },
  { fact: "the coffee of today", on: "coffee", studio: "Today1 cup" },
  { fact: "the highest coffee", on: "coffee", studio: "Highest2 cups" },
  { fact: "the soda of today", on: "energy", studio: "Today0 cl" },
  { fact: "the average soda", on: "energy", studio: "Average a day1.1 cl" },
  { fact: "the highest soda", on: "energy", studio: "Highest33 cl" },
  { fact: "the soda in all", on: "energy", studio: "In all33 cl" },
  {
    fact: "the energy of this week",
    on: "energy",
    studio: "This week0 kcal0 kg of body weight",
  },
  {
    fact: "alcohol as body weight",
    on: "weight",
    studio: "Alcohol as body weight0.17 kg1,290 kcal",
  },
  {
    fact: "soda as body weight",
    on: "weight",
    studio: "Soda as body weight0.04 kg280 kcal",
  },
];

const SLEEP_FACTS: readonly Fact[] = [
  {
    fact: "the average score of 7 nights",
    atlas: "Average score · 7 nights78",
    studio: "7 nights: avg 78, 5 of 7 scored",
    on: "last-night",
  },
  {
    fact: "the scored nights of the 7",
    atlas: "5 of 7 nights scored",
    studio: "5 of 7 scored",
    on: "last-night",
  },
  {
    fact: "the average score of 30 nights",
    atlas: "Average score · 30 nights76",
    studio: "Avg 76 · 28 of 30 n",
    on: "last-night",
  },
  {
    fact: "the scored nights of the 30",
    atlas: "28 of 30 nights scored",
    studio: "28 of 30 n",
    on: "last-night",
  },
  {
    fact: "the score of last night",
    atlas: "an average score of 76. Last night 80.",
    studio: "Score 80",
    on: "last-night",
  },
  {
    fact: "the average sleep",
    atlas: "on average 7 h 12 min of sleep a night",
    studio: "on average 7 h 12 min of sleep a night over 29 nights",
    on: "last-night",
  },
  {
    fact: "the names of the stages",
    atlas: "DeepREMLightAwake",
    studio: "DeepREMLightAwake",
    on: "last-night",
  },
  {
    fact: "the sentence of the score",
    atlas: "80 sentence of the score",
    studio: "80 sentence of the score",
    on: "last-night",
    inBoxOf: "Score every night",
  },
  {
    fact: "the sentence of the stages",
    atlas: "7 h sentence of the stages",
    studio: "7 h sentence of the stages",
    on: "last-night",
  },
];

const SLEEP_FACTS_IN_TABS: readonly Omit<Fact, "atlas">[] = [
  {
    fact: "the time slept, which the sentence gave",
    studio: "7 h 12 min",
    on: "last-night",
  },
  {
    fact: "the bedtime and the wake time, which the sentence gave",
    studio: "22:45 → 06:19",
    on: "last-night",
  },
  {
    fact: "the time asleep and the wake time on the dial",
    studio: "24-hour dial: asleep 22:45, up 06:19, 7 h 12 min",
    on: "last-night",
  },
  {
    fact: "the best night in some nights, which the sentence gave",
    studio: "Best in 10 nights",
    on: "last-night",
  },
  {
    fact: "the score against its average, which the ring gave",
    studio: "+4 vs 28-night avg",
    on: "last-night",
  },
  {
    fact: "the best score of 30 nights, which the ring gave",
    studio: "Best 80",
    on: "last-night",
  },
  {
    fact: "the day of the best score, which the ring gave",
    studio: "Best in 30 nights",
    on: "last-night",
    inBoxOf: "Score every night",
  },
  {
    fact: "the average score of 30 nights and its scored nights, which a chip gave",
    studio: "Avg 76 · 28 of 30 n",
    on: "last-night",
    inHeaderOf: "Score every night",
  },
  {
    fact: "the best score of 30 nights, which a chip gave",
    studio: "Best 80",
    on: "last-night",
    inHeaderOf: "Score every night",
  },
  {
    fact: "the average score of 7 nights and its scored nights, which a line gave",
    studio: "7 nights: avg 78, 5 of 7 scored",
    on: "last-night",
    inHeaderOf: "Score every night",
  },
  {
    fact: "the 30-night average beside the title, with the nights it covers",
    studio: "avg7628 n",
    on: "last-night",
    inHeaderOf: "Score every night",
  },
  {
    fact: "the best score beside the title",
    studio: "best80",
    on: "last-night",
    inHeaderOf: "Score every night",
  },
  {
    fact: "the 7-night average beside the title, with the nights it covers",
    studio: "5 n78",
    on: "last-night",
    inHeaderOf: "Score every night",
  },
  {
    fact: "the levels of the score, which the legend gave",
    studio: "Under 6060 to 7980 to 8990 and over",
    on: "last-night",
    inKeyOf: "Score every night",
  },
  {
    fact: "a night without a score and a night not recorded, which the legend gave",
    studio: "No scoreNot recorded",
    on: "last-night",
    inKeyOf: "Score every night",
  },
  {
    fact: "the meaning of each marker of a night",
    studio: "Public holiday or eveDay offOutingAlcoholic drinks",
    on: "last-night",
    inKeyOf: "Score every night",
  },
  {
    fact: "the stages of the night with their 7-night average",
    studio: "6 n 20% (1 h 30) → last 20% (1 h 30)",
    on: "last-night",
  },
  {
    fact: "the stages of the night against the previous night",
    studio: "Prev 23% (1 h 42) → last 23% (1 h 42)",
    on: "last-night",
    afterChoosing: "Previous night",
  },
  {
    fact: "the stages of the night against their 30-night average",
    studio: "29 n 54% (4 h 00) → last 54% (4 h 00)",
    on: "last-night",
    afterChoosing: "30-night average",
  },
  {
    fact: "the way to another night",
    studio: "Go to a night",
    on: "last-night",
  },
  {
    fact: "the 30 nights, one row a night",
    studio: "Show 30 nights",
    on: "last-night",
  },
  {
    fact: "the average sleep of 7 nights",
    studio: "Average, 6 nights7 h12 min",
    on: "duration",
  },
  {
    fact: "the average sleep of 30 nights",
    studio: "Average 29 n7 h12 min",
    on: "duration",
  },
  {
    fact: "the 30 nights of the strip, while no goal is set",
    studio: "Last 30 nights",
    on: "duration",
  },
  {
    fact: "no target while none is set",
    studio: "No target",
    on: "duration",
  },
  {
    fact: "the longest night of 30, with its date",
    studio: "LongestTue 20 Oct7 h12 min",
    on: "duration",
  },
  {
    fact: "the shortest night of 30, with its date",
    studio: "ShortestTue 20 Oct7 h12 min",
    on: "duration",
  },
  {
    fact: "the 30-night average on the bars of the longest and shortest nights",
    studio: "30-night average 7 h 12",
    on: "duration",
  },
  {
    fact: "the 30-night average of the hours beside the title, with the nights it covers",
    studio: "avg7 h 1229 n",
    on: "duration",
    inHeaderOf: "Hours every night",
  },
  {
    fact: "the longest night beside the title",
    studio: "longest7 h 12",
    on: "duration",
    inHeaderOf: "Hours every night",
  },
  {
    fact: "the 7-night average of the hours beside the title, with the nights it covers",
    studio: "6 n7 h 12",
    on: "duration",
    inHeaderOf: "Hours every night",
  },
  {
    fact: "the levels of the hours and a night not recorded, which the legend gave",
    studio: "Under 6 h6 to 7 h7 to 8 h8 h and overNot recorded",
    on: "duration",
    inKeyOf: "Hours every night",
  },
  {
    fact: "the meaning of each marker of a night on the hours",
    studio: "Public holiday or eveDay offOutingAlcoholic drinks",
    on: "duration",
    inKeyOf: "Hours every night",
  },
  {
    fact: "the deep sleep of the night",
    studio: "Deep sleep last night1 h 30",
    on: "stages",
  },
  {
    fact: "the share of deep sleep in the night",
    studio: "20% of the night",
    on: "stages",
  },
  {
    fact: "the four stages of the night on the ring",
    studio:
      "Stages of the night: Deep 1 h 30 min (20%), REM 1 h 42 min (23%), Light 4 h (54%), Awake 10 min (2%)",
    on: "stages",
  },
  ...(
    [
      ["REM", "1 h 42", "23%"],
      ["Light", "4 h 00", "54%"],
      ["Awake", "10 min", "2%"],
    ] as const
  ).map(([stage, value, share]) => ({
    fact: `the ${stage} of the night, its share and its difference with the 30-night share`,
    studio: `${stage}${value}${share} · 0 vs 29 n`,
    on: "stages",
  })),
  {
    fact: "the 30-night average of deep sleep",
    studio: "Deep sleep per nightAvg 1 h 30 min · 29 n",
    on: "stages",
  },
  {
    fact: "the 30-night average of REM",
    studio: "REM per nightAvg 1 h 42 min · 29 n",
    on: "stages",
  },
  {
    fact: "the 30-night average of light sleep",
    studio: "Avg 4 h · 29 n",
    on: "stages",
  },
  {
    fact: "the 30-night average of the time awake",
    studio: "Avg 10 min · 29 n",
    on: "stages",
  },
  ...(
    [
      ["deep sleep", "1 h 30 min"],
      ["REM", "1 h 42 min"],
      ["light sleep", "4 h"],
      ["the time awake", "10 min"],
    ] as const
  ).map(([stage, duration]) => ({
    fact: `the 30-night average, the longest and shortest night of ${stage}, with their days`,
    studio: `Last 30 nights · Avg ${duration} · 29 n · Longest ${duration}, Tue 20 Oct · Shortest ${duration}, Tue 20 Oct`,
    on: "stages",
  })),
  {
    fact: "the bedtime of the night",
    studio: "Asleep last night22:45",
    on: "schedule",
  },
  {
    fact: "the wake time of the night",
    studio: "Up at 06:19",
    on: "schedule",
  },
];

interface Reading {
  readonly fact: string;
  readonly atlas: readonly [chart: string, reading: RegExp];
  readonly studio: readonly [
    on: string,
    chart: string,
    reading: RegExp,
    by?: "days",
  ];
}

const DRINKS_READINGS: readonly Reading[] = [
  {
    fact: "the beer of a week",
    atlas: [
      "Alcoholic drinks per week · last 12 weeks",
      /^W46 · 9 Nov – 15 Nov: 3 drinks · 1\.5 L of beer$/,
    ],
    studio: [
      "drinks",
      "Drinks per week",
      /^W46 · 9 Nov – 15 Nov: 3 drinks · 1\.5 L of beer$/,
    ],
  },
  {
    fact: "the logged days of a week",
    atlas: [
      "Alcohol-free days per week · last 12 weeks",
      /6 alcohol-free days · 7 days logged$/,
    ],
    studio: [
      "alcohol-free",
      "Alcohol-free days per week",
      /6 alcohol-free days · 7 days logged$/,
    ],
  },
  {
    fact: "the energy of a week and its weight",
    atlas: [
      "Alcohol energy per week · last 12 weeks",
      /^W46 .*: 645 kcal · 0\.08 kg$/,
    ],
    studio: [
      "energy",
      "Alcohol energy per week",
      /^W46 .*: 645 kcal · 0\.08 kg$/,
    ],
  },
  {
    fact: "the water of a day",
    atlas: ["Water per day · last 30 days", /^Tue 17 Nov: 1\.25 L$/],
    studio: ["water", "Water per day", /^Tue 17 Nov: 1\.25 L$/],
  },
  {
    fact: "the coffee of a day",
    atlas: ["Coffee per day · last 30 days", /^Tue 17 Nov: 2 cups$/],
    studio: ["coffee", "Coffee per day", /^Tue 17 Nov: 2 cups$/],
  },
];

const SLEEP_READINGS: readonly Reading[] = [
  {
    fact: "the score of a night",
    atlas: ["Sleep score per night", /^Tue 17 Nov: 79$/],
    studio: ["last-night", "Score every night", /^Tue 17 Nov: 79$/, "days"],
  },
  {
    fact: "the duration and the stages of a night",
    atlas: [
      "Sleep duration by stage",
      /^Tue 17 Nov: 7 h 12 min · deep 1 h 30 min, REM 1 h 42 min, light 4 h, awake 10 min$/,
    ],
    studio: [
      "last-night",
      "Night by night",
      /^Tue 17 Nov: 7 h 12 min · deep 1 h 30 min, REM 1 h 42 min, light 4 h, awake 10 min/,
    ],
  },
];

let api: FakeApi;

function spokenTextOf(root: HTMLElement): string {
  const names = [...root.querySelectorAll("[aria-label]")].map(
    (element) => element.getAttribute("aria-label") ?? "",
  );
  const timers = within(root)
    .queryAllByRole("timer")
    .map(
      (timer) => `Alcohol-free for: ${timer.getAttribute("aria-label") ?? ""}`,
    );
  return [root.textContent, ...names, ...timers].join("\n");
}

async function shownOn(
  area: string,
  styleId: "atlas" | "studio",
  view?: string,
  drinksLayout: "tabs" | "sidebar" = "sidebar",
): Promise<HTMLElement> {
  renderStyled(
    api,
    `/areas/${area}${view === undefined ? "" : `?view=${view}`}`,
    { styleId, drinksLayout },
  );
  const main = await screen.findByRole("main");
  await vi.waitFor(() => {
    expect(main).not.toHaveTextContent("Loading…");
    expect(within(main).getAllByRole("heading").length).toBeGreaterThan(0);
    if (view !== "soda" && view !== "weight" && !view?.endsWith("nights")) {
      const stage = ["deep", "rem", "light", "awake"].includes(view ?? "");
      expect(main.querySelector('[data-part="insight"]') !== null).toBe(!stage);
    }
    expect(main.textContent).not.toMatch(/(?:month|Drinks)–/);
  });
  return main;
}

function readAll(chart: HTMLElement): readonly string[] {
  const slider = within(chart).getByRole("slider");
  fireEvent.focus(slider);
  fireEvent.keyDown(slider, { key: "Home" });
  const count = Number(slider.getAttribute("aria-valuemax"));
  return Array.from({ length: count }, () => {
    const text = slider.getAttribute("aria-valuetext") ?? "";
    fireEvent.keyDown(slider, { key: "ArrowRight" });
    return text;
  });
}

function readAllDays(matrix: HTMLElement): readonly string[] {
  const slider = within(matrix).getByRole("slider");
  fireEvent.focus(slider);
  fireEvent.keyDown(slider, { key: "Home" });
  const count = Number(slider.getAttribute("aria-valuemax"));
  return Array.from({ length: count }, () => {
    const text = slider.getAttribute("aria-valuetext") ?? "";
    fireEvent.keyDown(slider, { key: "ArrowDown" });
    return text;
  });
}

beforeEach(() => {
  vi.useFakeTimers({
    toFake: ["Date"],
    now: new Date("2026-11-18T12:00:00+01:00"),
  });
  api = new FakeApi(STUDIO_TODAY);
  fillDrinks(api);
  fillSleep(api);
  api.install();
  window.localStorage.clear();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe.each([
  ["drinks", DRINKS_FACTS],
  ["sleep", SLEEP_FACTS],
] as const)("the facts of %s", (area, facts) => {
  it("are all on the Atlas page", async () => {
    const atlas = spokenTextOf(await shownOn(area, "atlas"));

    expect(
      facts.filter((each) => !atlas.includes(each.atlas)).map((f) => f.fact),
    ).toEqual([]);
  });

  it.each([...new Set(facts.map(({ on }) => on))])(
    "keep their place in Studio on %s",
    async (view) => {
      const main = await shownOn(area, "studio", view);
      const boxes = facts.flatMap(({ on, inBoxOf }) =>
        on === view && inBoxOf !== undefined
          ? readAllDays(within(main).getByRole("figure", { name: inBoxOf }))
          : [],
      );
      const studio = [spokenTextOf(main), ...boxes].join("\n");

      expect(
        facts
          .filter((each) => each.on === view && !studio.includes(each.studio))
          .map(({ fact }) => fact),
      ).toEqual([]);
    },
  );
});

describe("the facts of drinks in tabs", () => {
  const inTabs = [...DRINKS_FACTS_IN_TABS, ...SIDEBAR_FACTS_IN_TABS];

  async function tabShown(tab: string): Promise<HTMLElement> {
    const main = await shownOn("drinks", "studio", tab, "tabs");
    await vi.waitFor(() => {
      expect(main).not.toHaveTextContent("–");
      expect(main.querySelector('[data-part="matrix-day"]')).not.toBeNull();
    });
    return main;
  }

  it("each have a tab", () => {
    expect(inTabs.filter(({ on }) => on === "nowhere")).toEqual([]);
    expect(inTabs.length).toBeGreaterThan(DRINKS_FACTS.length);
  });

  it.each(["alcohol", "water", "coffee", "energy", "weight"])(
    "keep their place on %s",
    async (tab) => {
      const main = await tabShown(tab);
      const daily = within(main).getByRole("slider", { name: /day by day$/ });
      const spoken = [
        spokenTextOf(main),
        daily.getAttribute("aria-valuetext"),
      ].join("\n");

      expect(
        inTabs
          .filter(({ on, studio }) => on === tab && !spoken.includes(studio))
          .map(({ fact }) => fact),
      ).toEqual([]);
    },
  );

  it.each([
    [
      "the beer of a week",
      "alcohol",
      "Drinks per week",
      /^W46 · 9 Nov – 15 Nov: 3 drinks · 1\.5 L of beer( · |$)/,
    ],
    [
      "the weeks over the limit, in the box of each",
      "alcohol",
      "Drinks per week",
      /^W46 .*: 3 drinks · .* · Over the limit · 4 of 12 weeks$/,
    ],
    [
      "the logged days of a week",
      "alcohol",
      "Alcohol-free days per week",
      /6 alcohol-free days · 7 days logged$/,
    ],
    [
      "the energy of a week and its weight",
      "energy",
      "Alcohol energy per week",
      /^W46 .*: 645 kcal · 0\.08 kg$/,
    ],
    ["the soda of a day", "energy", "Soda per day", /^Tue 17 Nov: 33 cl$/],
    ["the water of a day", "water", "Water per day", /^Tue 17 Nov: 1\.25 L$/],
    ["the coffee of a day", "coffee", "Coffee per day", /^Tue 17 Nov: 2 cups$/],
    [
      "the soda of any day, with its energy",
      "energy",
      /^Energy every day since/,
      /140 kcal · alcohol 0 kcal, soda 140 kcal \(33 cl\)$/,
    ],
    [
      "the energy of any day as body weight",
      "weight",
      /^Body weight every day since/,
      /84 g · alcohol 84 g, soda 0 g$/,
    ],
  ] as const)(
    "give %s on %s, with the keyboard",
    async (_, tab, chart, reading) => {
      const main = await tabShown(tab);

      const figure = within(main).getByRole("figure", { name: chart });
      const readings =
        typeof chart === "string" ? readAll(figure) : readAllDays(figure);
      expect(readings.some((text) => reading.test(text))).toBe(true);
    },
  );
});

describe.each([
  ["drinks", DRINKS_READINGS],
  ["sleep", SLEEP_READINGS],
] as const)("the charts of %s", (area, readings) => {
  it.each(readings)(
    "give $fact in Atlas and in Studio, with the keyboard",
    async ({ atlas, studio }) => {
      const [atlasChart, atlasReading] = atlas;
      await shownOn(area, "atlas");
      expect(
        readAll(screen.getByRole("figure", { name: atlasChart })).some((text) =>
          atlasReading.test(text),
        ),
      ).toBe(true);

      cleanup();
      const [view, studioChart, studioReading, by] = studio;
      await shownOn(area, "studio", view);
      const figure = screen.getByRole("figure", { name: studioChart });
      expect(
        (by === "days" ? readAllDays(figure) : readAll(figure)).some((text) =>
          studioReading.test(text),
        ),
      ).toBe(true);
    },
  );
});

describe("the facts of sleep in tabs", () => {
  async function tabShown(tab: string): Promise<HTMLElement> {
    renderStyled(api, `/areas/sleep?view=${tab}`, { styleId: "studio" });
    const main = await screen.findByRole("main");
    await vi.waitFor(() => {
      expect(main).not.toHaveTextContent("Loading…");
      expect(within(main).getAllByRole("figure").length).toBeGreaterThan(0);
    });
    return main;
  }

  it("cover every fact of the former pages", () => {
    expect(SLEEP_FACTS_IN_TABS.length).toBeGreaterThan(SLEEP_FACTS.length);
  });

  it.each(["last-night", "duration", "stages", "schedule"])(
    "keep their place on %s",
    async (tab) => {
      const main = await tabShown(tab);
      const boxes = SLEEP_FACTS_IN_TABS.flatMap(({ on, inBoxOf }) =>
        on === tab && inBoxOf !== undefined
          ? readAllDays(within(main).getByRole("figure", { name: inBoxOf }))
          : [],
      );
      const first = spokenTextOf(main);
      const chosen = [
        ...new Set(
          SLEEP_FACTS_IN_TABS.flatMap(({ on, afterChoosing }) =>
            on === tab && afterChoosing !== undefined ? [afterChoosing] : [],
          ),
        ),
      ].map((name) => {
        fireEvent.click(within(main).getByRole("radio", { name }));
        return spokenTextOf(main);
      });
      const spoken = [first, ...boxes, ...chosen].join("\n");
      const headerOf = (chart: string): string =>
        within(main)
          .getByRole("figure", { name: chart })
          .querySelector('[data-part="reveal-heading"]')?.textContent ?? "";
      const keyOf = (chart: string): string => {
        const button = within(
          within(main).getByRole("figure", { name: chart }),
        ).getByRole("button", { name: "Key of the squares" });
        fireEvent.focus(button);
        const key = screen.getByRole("note").textContent;
        fireEvent.blur(button);
        return key;
      };
      const placeOf = ({ inHeaderOf, inKeyOf }: Omit<Fact, "atlas">): string =>
        inHeaderOf !== undefined
          ? headerOf(inHeaderOf)
          : inKeyOf !== undefined
            ? keyOf(inKeyOf)
            : spoken;

      expect(
        SLEEP_FACTS_IN_TABS.filter(
          (each) => each.on === tab && !placeOf(each).includes(each.studio),
        ).map(({ fact }) => fact),
      ).toEqual([]);
    },
  );

  it.each([
    [
      "a night without a score, which the strip of nights gave",
      "last-night",
      "Score every night",
      /^Sat 14 Nov: No score$/,
    ],
    [
      "a night that was not recorded, which the strip of nights gave",
      "last-night",
      "Score every night",
      /^Fri 13 Nov: Not recorded$/,
    ],
    [
      "the deep sleep of any night, which the Deep page gave",
      "stages",
      "Deep sleep every night",
      /^Tue 17 Nov: 1 h 30 min$/,
    ],
    [
      "the bedtime of any night",
      "schedule",
      "Bedtime every night",
      /^Tue 17 Nov: 22:45$/,
    ],
  ] as const)(
    "give %s on %s, with the keyboard",
    async (_, tab, chart, reading) => {
      const main = await tabShown(tab);

      const figure = within(main).getByRole("figure", { name: chart });
      expect(readAllDays(figure).some((text) => reading.test(text))).toBe(true);
    },
  );

  it.each([
    [
      "the stages of any of the last nights, which the stage pages gave",
      "stages",
      "Stages, last 14 nights",
      /^Tue 17 Nov: 7 h 12 min · deep 1 h 30 min, REM 1 h 42 min, light 4 h, awake 10 min/,
    ],
    [
      "the light sleep and the time awake of the last 30 nights",
      "last-night",
      "Night by night",
      /light 4 h, awake 10 min/,
    ],
    [
      "the hours of a night",
      "last-night",
      "Hours and score per night",
      /^Tue 17 Nov: 7\.2 h · score 79$/,
    ],
    [
      "the hours of a night without a score",
      "last-night",
      "Hours and score per night",
      /^Sat 14 Nov: 7\.2 h · no score$/,
    ],
    [
      "the score of a week",
      "last-night",
      "Score per week",
      /^W46: avg score 7\d$/,
    ],
    [
      "the score of the current week, in progress",
      "last-night",
      "Score per week",
      /^W47 · in progress: avg score 79$/,
    ],
  ] as const)(
    "give %s on %s, with the keyboard",
    async (_, tab, chart, reading) => {
      const main = await tabShown(tab);

      const figure = within(main).getByRole("figure", { name: chart });
      expect(readAll(figure).some((text) => reading.test(text))).toBe(true);
    },
  );

  it("give the score of each of the last 14 nights in the box of its bar, the same as in the matrix", async () => {
    const main = await tabShown("last-night");
    const scoreOf = (pattern: RegExp, texts: readonly string[]) =>
      new Map(
        texts.flatMap((text) => {
          const found = pattern.exec(text);
          return found?.[1] === undefined ? [] : [[found[1], found[2]]];
        }),
      );
    const bars = scoreOf(
      /^(\w{3} \d+ \w{3}): [\d.]+ h · (score \d+|no score)$/,
      readAll(
        within(main).getByRole("figure", { name: "Hours and score per night" }),
      ),
    );
    const matrix = scoreOf(
      /^(\w{3} \d+ \w{3}): (\d+|No score)/,
      readAllDays(
        within(main).getByRole("figure", { name: "Score every night" }),
      ),
    );

    expect(bars.size).toBe(13);
    for (const [night, score] of bars) {
      expect(score, night).toBe(
        matrix.get(night) === "No score"
          ? "no score"
          : `score ${matrix.get(night) ?? "?"}`,
      );
    }
  });

  it("give the nightly goal on the hours of Last night", async () => {
    api.goals = goalsSchema.parse({ nightlySleepMinutes: 480 });
    const main = await tabShown("last-night");

    expect(
      spokenTextOf(
        within(main).getByRole("figure", { name: "Hours and score per night" }),
      ),
    ).toContain("8 h");
  });

  it("give the goal, the nights at it and the 7-night gap to it on Duration", async () => {
    api.goals = goalsSchema.parse({ nightlySleepMinutes: 480 });
    const main = await tabShown("duration");
    const spoken = spokenTextOf(main);

    for (const fact of [
      "Last 30 nights against your 8 h goal",
      "0 at goal",
      "−48 min a night",
    ]) {
      expect(spoken).toContain(fact);
    }
  });
});
