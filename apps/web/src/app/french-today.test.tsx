import { fireEvent, render, screen, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AppProviders } from "../../test/app-providers";
import { FakeApi } from "../../test/fake-api";
import { garminNight, garminRun, garminSync } from "../../test/fake-garmin-api";
import { fakeStillMapModule } from "../../test/fake-still-map";
import { WORK_OUT_LOOKUP } from "../../test/fake-vocabulary-api";
import { frenchName } from "../../test/french-name";
import { CURL, PLANK, PUSH_UP } from "../../test/gym-fixtures";
import { leftoverEnglishIn } from "../../test/leftover-english";
import { readingBook, watchedTheOffice } from "../../test/render-learning";
import { INSTALLED_MAP, readyRoadDay } from "../../test/road-fixtures";
import { SCORE, scoreHistory } from "../../test/score-fixtures";
import { createDataClient } from "../data";
import {
  readingGoalPlan,
  stretchingPlan,
  vacuumPlan,
} from "../features/plans/plan-samples";
import { CLASSIC_STYLE_ID } from "../style";
import { appRoutes } from "./routes";

vi.mock("../ui/RouteMap/still-map", () => fakeStillMapModule());

const TODAY = "2026-11-18";

let api: FakeApi;

function fillToday(): void {
  api.score = SCORE;
  api.scoreHistory = scoreHistory(
    "2026-05-27",
    TODAY,
    (index) => 386 + index * 2,
  );
  api.setDay("2026-11-09", { drinks: [{ type: "beer", quantity: 4 }] });
  api.setDay("2026-11-16", { drinks: [{ type: "beer", quantity: 1 }] });
  api.setDay(TODAY, {
    weightKg: 82.1,
    drinks: [
      { type: "water", quantity: 6 },
      { type: "wine", quantity: 2 },
    ],
    mood: 4,
    energy: 2,
    memo: "Une bonne journée",
    outings: [
      {
        description: "Cinéma",
        start: "20:00",
        end: "23:30",
        people: ["Romain", "Sarah"],
      },
    ],
  });
  api.setGoals({
    targetWeightKg: 78,
    weeklyRunningKm: 20,
    weeklyDrinkLimit: 4,
    weeklyAlcoholFreeDays: 5,
  });
  api.streak = { current: 3, longest: 12 };
  api.alcoholFreeStretch = {
    state: "counting",
    currentStretchStart: "2026-11-16T22:48:00.000Z",
    countedFrom: "last_drink",
    lastDrinkDay: "2026-11-16",
    longestStretch: {
      start: "2026-08-01T00:00:00.000Z",
      end: "2026-08-10T06:00:00.000Z",
    },
  };
  api.records = {
    longestRun: { activityId: 7, date: "2026-11-08", distanceM: 10000 },
    bestSleep: { date: "2026-11-03", score: 88 },
    longestStreak: { days: 55 },
    lowestWeight: { date: "2026-11-09", weightKg: 82.4 },
    mostSteps: { date: "2026-10-15", steps: 23180 },
    bestRunningWeek: { date: "2026-11-08", distanceM: 26100 },
    mostGymSessions: { date: "2026-10-22", sessions: 4 },
  };
  api.weeklyTargets = {
    isoWeek: "2026-W47",
    from: "2026-11-16",
    to: "2026-11-22",
    through: TODAY,
    targets: [
      { key: "gym", amount: 1, target: 3 },
      { key: "englishEpisodes", amount: 2, target: 3 },
      { key: "reading", amount: 41, target: 70 },
      { key: "alcoholFreeDays", amount: 2, target: 5 },
      { key: "running", amount: 20.5, target: 20 },
    ],
    drinks: { count: 3, limit: 4 },
  };
  api.garmin.status = {
    ...api.garmin.status,
    state: "idle",
    lastSync: garminSync(1),
    lastSuccessAt: "2026-11-18T09:00:00.000Z",
  };
  api.garmin.setDay({
    date: TODAY,
    steps: 10432,
    restingHeartRate: 52,
    sleep: garminNight(),
  });
  api.garmin.addActivity(garminRun(7, TODAY, 10000));
  api.plans.plans = [vacuumPlan(), stretchingPlan(), readingGoalPlan()];
  api.roadConfigured = true;
  api.roadMap = INSTALLED_MAP;
  api.roadDays = { [TODAY]: readyRoadDay(TODAY) };
  api.learning.watch(watchedTheOffice(api), 1, 3, TODAY);
  readingBook(api);
  const routine = api.gym.addRoutine({
    name: "À la maison",
    exercises: [
      { exerciseId: PUSH_UP.id, sets: 3, reps: 8 },
      { exerciseId: CURL.id, sets: 3, reps: 10, weightKg: 10 },
    ],
  });
  api.gym.addWorkout({
    day: TODAY,
    routineId: routine.id,
    start: "18:30",
    durationSeconds: 2400,
    sets: [
      { exerciseId: PUSH_UP.id, reps: 8 },
      { exerciseId: CURL.id, reps: 10, weightKg: 10 },
      { exerciseId: PLANK.id, seconds: 45 },
    ],
  });
}

function typedByTheUser(): readonly string[] {
  return [
    ...api.plans.plans.map(({ name }) => name),
    ...api.calendar.calendars.map(({ name }) => name),
    ...api.gym.exercises.map(({ name }) => name),
    "The Office",
    "Episode 1.3",
  ];
}

function renderInFrench(styleId: string): void {
  const router = createMemoryRouter(appRoutes, { initialEntries: ["/"] });
  render(
    <AppProviders
      client={createDataClient({ retries: 0 })}
      initialLanguage="fr"
      initialStyleId={styleId}
    >
      <RouterProvider router={router} />
    </AppProviders>,
  );
}

async function openPanel(): Promise<HTMLElement> {
  renderInFrench(CLASSIC_STYLE_ID);
  await within(await screen.findByRole("main")).findAllByText(/82,1/);
  fireEvent.click(screen.getByRole("button", { name: "Noter la journée" }));
  const panel = screen.getByRole("dialog", { name: "Noter la journée" });
  await within(panel).findByText("Mémo");
  await within(panel).findByRole("list", { name: "Épisodes de ce jour" });
  await within(panel).findByRole("list", { name: "Séances de la journée" });
  return panel;
}

function leftIn(element: HTMLElement): readonly string[] {
  return leftoverEnglishIn(element, typedByTheUser());
}

beforeEach(() => {
  vi.useFakeTimers({
    toFake: ["Date"],
    now: new Date("2026-11-18T12:00:00+01:00"),
  });
  api = new FakeApi(TODAY);
  api.language = "fr";
  api.install();
  window.localStorage.clear();
  fillToday();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Today in French", () => {
  it.each(["atlas", CLASSIC_STYLE_ID, "source", "studio"])(
    "leaves no English in the %s style",
    async (styleId) => {
      api.settings = { ...api.settings, styleId };
      renderInFrench(styleId);

      const main = await screen.findByRole("main");
      await within(main).findByRole("heading", {
        level: 1,
        name: "Aujourd’hui",
      });
      await within(main).findAllByText(vacuumPlan().name);
      await within(main).findAllByText(/82,1/);
      await within(main).findAllByText(/10\s?432/);

      expect(leftIn(main)).toEqual([]);
    },
  );
});

describe("the Log day panel in French", () => {
  it("leaves no English in any of its sections", async () => {
    const panel = await openPanel();

    expect(leftIn(panel)).toEqual([]);
    expect(
      within(panel).getByText("1 épisode", { exact: false }),
    ).toBeVisible();
    fireEvent.click(
      within(panel).getByRole("button", { name: "Ajouter une sortie" }),
    );
    expect(leftIn(panel)).toEqual([]);
  });

  it("writes the weight with a comma and reads a comma back", async () => {
    const panel = await openPanel();
    const weight = within(panel).getByRole("textbox", { name: "Poids" });

    expect(weight).toHaveValue("82,1");
    fireEvent.change(weight, { target: { value: "82,4" } });
    await vi.waitFor(
      () => {
        expect(api.lastSavedBody()).toMatchObject({ weightKg: 82.4 });
      },
      { timeout: 4000 },
    );
  });

  it("leaves no English in the panel of a word", async () => {
    const panel = await openPanel();
    fireEvent.click(
      within(panel).getAllByRole("button", { name: /^Ajouter un mot/ })[0] ??
        panel,
    );

    const words = await screen.findByRole("dialog", { name: "Ajouter un mot" });
    fireEvent.change(
      within(words).getByRole("textbox", { name: "Mot ou expression" }),
      { target: { value: "work out" } },
    );
    await within(words).findAllByRole("radio", {}, { timeout: 4000 });
    const offered = WORK_OUT_LOOKUP.senses.flatMap(
      ({ definition, example, translation }) =>
        [definition, example, translation].filter((text) => text !== null),
    );

    expect(
      leftoverEnglishIn(words, [...typedByTheUser(), ...offered, "work out"]),
    ).toEqual([]);
  });

  it("leaves no English in the panel of a workout", async () => {
    const panel = await openPanel();
    fireEvent.click(
      within(panel).getByRole("button", {
        name: new RegExp(
          `^${frenchName("Ouvrir À la maison :").source.slice(1, -1)}`,
        ),
      }),
    );

    const workout = await screen.findByRole("dialog", {
      name: "Noter une séance",
    });
    await within(workout).findByRole("textbox", { name: "Notes" });
    expect(leftIn(workout)).toEqual([]);
  });
});
