import { fireEvent, render, screen, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AppProviders } from "../../test/app-providers";
import { CAUSAL_OR_MEDICAL_IN_FRENCH } from "../../test/cautious-words";
import { FakeApi } from "../../test/fake-api";
import { frenchName } from "../../test/french-name";
import { leftoverEnglishIn } from "../../test/leftover-english";
import {
  aftermathAnswer,
  bestDaysAnswer,
  driversAnswer,
  progressAnswer,
} from "../../test/reading-fixtures";
import { linkedStatistics, noStatistics } from "../../test/statistics-fixtures";
import { createDataClient } from "../data";
import { readyMadeCharts } from "../features/statistics/chart-draft";
import {
  bestDayMeasureOf,
  driversMeasureOf,
  outcomesOf,
  triggerOf,
} from "../features/statistics/reading-choices";
import { wordingOf } from "../style";
import { appRoutes } from "./routes";

const PATH = "/statistics/insights";
const SENTENCE = "une phrase déjà écrite en français";
const SENTENCE_FIELDS: ReadonlySet<string> = new Set([
  "delayText",
  "intervalText",
  "momentText",
  "sentence",
  "text",
]);

const TABS = [
  ["", "Vue d’ensemble"],
  ["/all-series", "Toutes les mesures"],
  ["/my-charts", "Mes graphiques"],
  ["/drivers", "Habitudes"],
  ["/best-days", "Meilleurs jours"],
  ["/aftermath", "Lendemains"],
  ["/progress", "Progression"],
] as const;

let api: FakeApi;

function withFrenchSentences<Answer>(answer: Answer): Answer {
  let place = 0;
  return JSON.parse(JSON.stringify(answer), (key, value: unknown) => {
    if (typeof value !== "string" || !SENTENCE_FIELDS.has(key)) {
      return value;
    }
    place += 1;
    return `${SENTENCE} ${String(place)}`;
  }) as Answer;
}

function renderAt(path: string): void {
  const router = createMemoryRouter(appRoutes, {
    initialEntries: [`${PATH}${path}`],
  });
  render(
    <AppProviders
      client={createDataClient({ retries: 0 })}
      initialLanguage="fr"
    >
      <RouterProvider router={router} />
    </AppProviders>,
  );
}

async function openedPage(path: string): Promise<HTMLElement> {
  renderAt(path);
  const main = await screen.findByRole("main");
  await within(main).findByRole("link", { name: "Vue d’ensemble" });
  await vi.waitFor(() => {
    expect(main.querySelector('[aria-busy="true"]')).toBeNull();
    expect(main.querySelector("[data-state]")).not.toBeNull();
  });
  return main;
}

beforeEach(() => {
  api = new FakeApi("2026-12-15");
  api.language = "fr";
  api.statistics = (asked) => ({
    ...withFrenchSentences(linkedStatistics(asked)),
    sentences: {
      ...linkedStatistics(asked).sentences,
      day: SENTENCE,
      week: null,
    },
  });
  api.readings = {
    "/statistics/drivers": (query) =>
      withFrenchSentences(
        driversAnswer(driversMeasureOf(query.get("measure"))),
      ),
    "/statistics/best-days": (query) =>
      withFrenchSentences(
        bestDaysAnswer(bestDayMeasureOf(query.get("measure"))),
      ),
    "/statistics/aftermath": (query) =>
      withFrenchSentences(
        aftermathAnswer(
          triggerOf(query.get("trigger")),
          outcomesOf(query.get("outcomes")),
        ),
      ),
    "/statistics/progress": () => withFrenchSentences(progressAnswer()),
  };
  api.charts.hold(
    ...readyMadeCharts(wordingOf("fr")).map(({ chart }) => chart),
    { title: "Mes pas", type: "bars", series: ["steps"], days: 90 },
  );
  api.install();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Insights in French", () => {
  it.each(TABS)("leaves no English in the tab %s", async (path, label) => {
    const main = await openedPage(path);

    expect(
      within(within(main).getByRole("navigation", { name: "Insights" }))
        .getAllByRole("link")
        .map((link) => link.textContent),
    ).toEqual(TABS.map(([, name]) => name));
    expect(within(main).getByRole("link", { name: label })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(leftoverEnglishIn(main)).toEqual([]);
  });

  it.each(TABS)(
    "promises no cause and gives no medical advice in the tab %s",
    async (path) => {
      const main = await openedPage(path);

      expect(main.textContent).not.toBe("");
      expect(CAUSAL_OR_MEDICAL_IN_FRENCH.exec(main.textContent)).toBeNull();
    },
  );

  it("leaves no English in the chart editor, whatever the type", async () => {
    await openedPage("/my-charts");
    fireEvent.click(screen.getByRole("button", { name: "Nouveau graphique" }));
    const editor = screen.getByRole("dialog");

    for (const type of ["Lignes", "Aire", "Barres", "Barres empilées"]) {
      fireEvent.click(within(editor).getByRole("radio", { name: type }));
      expect(leftoverEnglishIn(editor)).toEqual([]);
    }
  });

  it("asks before deleting a chart, in French", async () => {
    const main = await openedPage("/my-charts");
    fireEvent.click(
      within(main).getByRole("button", { name: "Supprimer Mes pas" }),
    );

    expect(
      within(main).getByRole("group", {
        name: frenchName("Supprimer « Mes pas » ?"),
      }),
    ).toBeVisible();
    expect(leftoverEnglishIn(main)).toEqual([]);
  });

  it("invites in French when there is no data and no chart", async () => {
    api.statistics = noStatistics;
    api.charts.hold();

    expect(leftoverEnglishIn(await openedPage("/my-charts"))).toEqual([]);
  });

  it.each([
    ["", "/api/statistics/insights"],
    ["/drivers", "/api/statistics/drivers"],
    ["/best-days", "/api/statistics/best-days"],
    ["/aftermath", "/api/statistics/aftermath"],
    ["/progress", "/api/statistics/progress"],
  ])(
    "asks the API for the sentences of the tab %s in French",
    async (path, address) => {
      await openedPage(path);

      const asked = api.requestsTo("GET", address);
      expect(asked.length).toBeGreaterThan(0);
      expect(
        asked.map(({ query }) => new URLSearchParams(query).get("language")),
      ).toEqual(asked.map(() => "fr"));
    },
  );
});
