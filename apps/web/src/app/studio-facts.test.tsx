import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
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

const SLEEP_FACTS: readonly Fact[] = [
  {
    fact: "the average score of 7 nights",
    atlas: "Average score · 7 nights78",
    studio: "Average score78over 5 nights",
    on: "7-nights",
  },
  {
    fact: "the scored nights of the 7",
    atlas: "5 of 7 nights scored",
    studio: "Nights with a score5 of 7",
    on: "7-nights",
  },
  {
    fact: "the average score of 30 nights",
    atlas: "Average score · 30 nights76",
    studio: "Average score76over 28 nights",
    on: "30-nights",
  },
  {
    fact: "the scored nights of the 30",
    atlas: "28 of 30 nights scored",
    studio: "Nights with a score28 of 30",
    on: "30-nights",
  },
  {
    fact: "the score of last night",
    atlas: "an average score of 76. Last night 80.",
    studio: "an average score of 76 over 28 nights. Last night 80.",
    on: "last-night",
  },
  {
    fact: "the average sleep",
    atlas: "on average 7 h 12 min of sleep a night",
    studio: "on average 7 h 12 min of sleep a night over 29 nights",
    on: "all-nights",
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
  },
  {
    fact: "the sentence of the stages",
    atlas: "7 h sentence of the stages",
    studio: "7 h sentence of the stages",
    on: "all-nights",
  },
];

interface Reading {
  readonly fact: string;
  readonly atlas: readonly [chart: string, reading: RegExp];
  readonly studio: readonly [on: string, chart: string, reading: RegExp];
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
    studio: ["last-night", "Score, 30 nights", /^Tue 17 Nov: 79$/],
  },
  {
    fact: "the duration and the stages of a night",
    atlas: [
      "Sleep duration by stage",
      /^Tue 17 Nov: 7 h 12 min · deep 1 h 30 min, REM 1 h 42 min, light 4 h, awake 10 min$/,
    ],
    studio: [
      "all-nights",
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
): Promise<HTMLElement> {
  renderStyled(
    api,
    `/areas/${area}${view === undefined ? "" : `?view=${view}`}`,
    { styleId },
  );
  const main = await screen.findByRole("main");
  await vi.waitFor(() => {
    expect(main).not.toHaveTextContent("Loading…");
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
      const studio = spokenTextOf(await shownOn(area, "studio", view));

      expect(
        facts
          .filter((each) => each.on === view && !studio.includes(each.studio))
          .map(({ fact }) => fact),
      ).toEqual([]);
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
      const [view, studioChart, studioReading] = studio;
      await shownOn(area, "studio", view);
      expect(
        readAll(screen.getByRole("figure", { name: studioChart })).some(
          (text) => studioReading.test(text),
        ),
      ).toBe(true);
    },
  );
});
