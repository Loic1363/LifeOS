import type {
  CalendarDateText,
  ChartInsight,
  DrinksLayout,
  DrinkStatisticsResponse,
  InsightChart,
} from "@lifeos/contracts";
import { render } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { appRoutes } from "../src/app/routes";
import { addDays, createDataClient, isoWeekdayOf } from "../src/data";
import type { Language } from "../src/language";
import { AppProviders } from "./app-providers";
import { emptyDrinkStatistics, type FakeApi } from "./fake-api";
import { garminNight } from "./fake-garmin-api";

export const STUDIO_TODAY = "2026-11-18";
export const LAST_WEEK = "2026-W46";

type Router = ReturnType<typeof createMemoryRouter>;

export interface StyledPage {
  readonly styleId: "atlas" | "studio";
  readonly language?: Language;
  readonly drinksLayout?: DrinksLayout;
}

export function renderStyled(
  api: FakeApi,
  path: string,
  { styleId, language = "en", drinksLayout = "sidebar" }: StyledPage,
): Router {
  api.settings = { ...api.settings, styleId };
  api.language = language;
  api.drinksLayout = drinksLayout;
  const router = createMemoryRouter(appRoutes, { initialEntries: [path] });
  render(
    <AppProviders
      client={createDataClient({ retries: 0 })}
      initialStyleId={styleId}
      initialLanguage={language}
    >
      <RouterProvider router={router} />
    </AppProviders>,
  );
  return router;
}

function insight(
  chart: InsightChart,
  figure: string,
  rest: string,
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
      tone: "good",
      rule: "record",
      period: { kind: key.includes("W") ? "week" : "day", key },
    },
  };
}

export function monthOfDrinks(
  overrides: Partial<DrinkStatisticsResponse> = {},
): DrinkStatisticsResponse {
  const empty = emptyDrinkStatistics(STUDIO_TODAY);
  return {
    ...empty,
    lastAlcoholicDrink: { date: "2026-11-10", daysSince: 8 },
    month: {
      ...empty.month,
      loggedDays: 17,
      alcoholFreeDays: 14,
      alcoholicDrinks: 6,
      alcoholUnits: 11.84,
      alcoholicKcal: 1290,
      alcoholicBodyWeightKg: 0.167532,
      sugaryKcal: 279.84,
      sugaryBodyWeightKg: 0.036343,
    },
    previousMonth: {
      ...empty.previousMonth,
      alcoholicDrinks: 8,
      alcoholUnits: 15.8,
    },
    changes: {
      alcoholicDrinks: -2,
      alcoholicDrinksFraction: -0.25,
      alcoholUnits: -3.96,
      alcoholUnitsFraction: -0.25,
    },
    weightImpact: {
      monthKg: 0.2,
      withoutAlcohol: { actualChangeKg: -0.9, withoutAlcoholChangeKg: -1.1 },
      nextMonth: { kg: 0.4, days: 31 },
    },
    ...overrides,
  };
}

const beer = (quantity: number) =>
  ({ type: "beer", sizeMl: 500, quantity, abvPercent: 5 }) as const;

export function fillDrinks(api: FakeApi): void {
  for (let back = 0; back < 30; back += 1) {
    const date: CalendarDateText = addDays(STUDIO_TODAY, -back);
    api.setDay(date, {
      drinks: [
        { type: "water", quantity: 4 + (back % 3) },
        { type: "coffee", quantity: 1 + (back % 2) },
        ...(isoWeekdayOf(date) === 2 && back > 1 ? [beer(3)] : []),
        ...(back === 1
          ? [{ type: "soda", sizeMl: 330, quantity: 1 } as const]
          : []),
      ],
    });
  }
  api.setGoals({ weeklyDrinkLimit: 2, weeklyAlcoholFreeDays: 5 });
  api.drinkStatistics = monthOfDrinks();
  api.alcoholFreeStretch = {
    state: "counting",
    currentStretchStart: "2026-11-10T20:00:00.000Z",
    countedFrom: "last_drink",
    lastDrinkDay: "2026-11-10",
    longestStretch: {
      start: "2026-10-06T16:00:00.000Z",
      end: "2026-10-24T20:00:00.000Z",
    },
  };
  api.insights.drinks = [
    insight("alcoholicDrinks", "3 glasses", " sentence of drinks", LAST_WEEK),
    insight("alcoholFreeDays", "6 free", " sentence of free days", LAST_WEEK),
    insight("alcoholEnergy", "645", " sentence of energy", LAST_WEEK),
    insight("water", "1.5 L", " sentence of water", STUDIO_TODAY),
    insight("coffee", "1 cup", " sentence of coffee", STUDIO_TODAY),
  ];
}

export function fillSleep(api: FakeApi): void {
  for (let back = 0; back < 30; back += 1) {
    const date = addDays(STUDIO_TODAY, -back);
    api.garmin.setDay({
      date,
      sleep:
        back === 5
          ? null
          : garminNight({
              score: back === 4 ? null : 80 - (back % 10),
              startLocal: `${addDays(date, -1)}T22:45:00`,
              endLocal: `${date}T06:19:00`,
            }),
    });
  }
  api.insights.sleep = [
    insight("sleepScore", "80", " sentence of the score", STUDIO_TODAY),
    insight("sleepStages", "7 h", " sentence of the stages", "2026-11-17"),
  ];
}
