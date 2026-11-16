import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FakeApi } from "../../../test/fake-api";
import { CRUNCH, CURL, PLANK, PUSH_UP } from "../../../test/gym-fixtures";
import { dayCard, findDayCards, renderToday } from "../../../test/render-today";
import { NO_ROUTINE_TO_START } from "./GymEntrySection";

const TODAY = "2026-11-15";

const HOME = {
  name: "Home routine",
  exercises: [
    { exerciseId: PUSH_UP.id, sets: 3, reps: 8 },
    { exerciseId: CRUNCH.id, sets: 3, reps: 10 },
    { exerciseId: CURL.id, sets: 3, reps: 10, weightKg: 10 },
  ],
};

const TYPICAL_SETS = [
  ...[1, 2, 3].map(() => ({ exerciseId: PUSH_UP.id, reps: 8 })),
  ...[1, 2, 3].map(() => ({ exerciseId: CRUNCH.id, reps: 10 })),
  ...[1, 2, 3].map(() => ({ exerciseId: CURL.id, reps: 10, weightKg: 10 })),
];

let api: FakeApi;
let started: number[];

async function openPanel(): Promise<HTMLElement> {
  renderToday({
    onStartRoutine: (routineId) => {
      started.push(routineId);
    },
  });
  await findDayCards();
  fireEvent.click(screen.getByRole("button", { name: "Log day" }));
  return screen.getByRole("dialog", { name: "Log day" });
}

async function gymCard(panel: HTMLElement): Promise<HTMLElement> {
  const card = (
    await within(panel).findByRole("heading", { name: "Gym" })
  ).closest("section");
  if (card === null) {
    throw new Error("The panel has no Gym card");
  }
  return card;
}

async function startButton(card: HTMLElement): Promise<HTMLElement> {
  const button = within(card).getByRole("button", { name: "Start routine" });
  await waitFor(() => {
    expect(button).toBeEnabled();
  });
  return button;
}

function summaryOf(card: HTMLElement): string {
  return card.querySelector('[data-part="card-header"] p')?.textContent ?? "";
}

beforeEach(() => {
  api = new FakeApi(TODAY);
  api.install();
  started = [];
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the Gym card of the entry panel", () => {
  it("says there is no workout and offers to log one or to start a routine", async () => {
    const card = await gymCard(await openPanel());

    expect(await within(card).findByText("No workout")).toBeInTheDocument();
    expect(
      within(card).getByRole("button", { name: "Log workout" }),
    ).toBeInTheDocument();
    expect(
      within(card).getByRole("button", { name: "Start routine" }),
    ).toBeInTheDocument();
    expect(card.querySelector("h3 [data-area]")).toHaveAttribute(
      "data-area",
      "gym",
    );
  });

  it("summarises the workouts of the day: exercises, sets and workouts", async () => {
    const routine = api.gym.addRoutine(HOME);
    api.gym.addWorkout({
      routineId: routine.id,
      start: "18:30",
      durationSeconds: 1260,
      sets: TYPICAL_SETS,
    });
    api.gym.addWorkout({ sets: TYPICAL_SETS.slice(0, 3) });
    api.gym.addWorkout({ day: "2026-11-14", sets: TYPICAL_SETS });
    const card = await gymCard(await openPanel());

    expect(
      await within(card).findByText("3 exercises · 12 sets · 2 workouts"),
    ).toBeInTheDocument();
    expect(
      within(within(card).getByRole("list", { name: "Workouts of the day" }))
        .getAllByRole("button")
        .map((row) => row.textContent),
    ).toEqual([
      "Home routine3 exercises · 9 sets · 18:30 · 21 min",
      "Workout1 exercise · 3 sets",
    ]);
  });

  it("names the workouts only when there are several", async () => {
    api.gym.addWorkout({ sets: TYPICAL_SETS });
    const card = await gymCard(await openPanel());

    await waitFor(() => {
      expect(summaryOf(card)).toBe("3 exercises · 9 sets");
    });
  });

  it("opens the workout panel on the day, saves the chosen routine at Done, and comes back to the day", async () => {
    api.gym.addRoutine(HOME);
    const panel = await openPanel();
    fireEvent.click(
      within(await gymCard(panel)).getByRole("button", { name: "Log workout" }),
    );

    const workout = await screen.findByRole("dialog", { name: "Log workout" });
    expect(screen.queryByRole("dialog", { name: "Log day" })).toBeNull();
    expect(workout).toHaveTextContent("Sun 15 Nov");
    fireEvent.click(
      await within(workout).findByRole("button", { name: "Home routine" }),
    );
    await within(workout).findByText("3 exercises · 9 sets");
    expect(api.gym.storedWorkouts()).toHaveLength(0);
    fireEvent.click(within(workout).getByRole("button", { name: "Done" }));
    await waitFor(() => {
      expect(api.gym.storedWorkouts()).toHaveLength(1);
    });

    const back = await gymCard(
      await screen.findByRole("dialog", { name: "Log day" }),
    );
    await waitFor(() => {
      expect(summaryOf(back)).toBe("3 exercises · 9 sets");
    });
    expect(api.gym.storedWorkouts()[0]?.day).toBe(TODAY);
  });

  it("reopens a workout of the day from its row", async () => {
    api.gym.addWorkout({ sets: [{ exerciseId: PLANK.id, seconds: 40 }] });
    const card = await gymCard(await openPanel());

    fireEvent.click(
      await within(card).findByRole("button", { name: /^Open Workout/ }),
    );

    const workout = await screen.findByRole("dialog", { name: "Log workout" });
    expect(
      within(workout).getByRole("textbox", { name: "Seconds, set 1 of Plank" }),
    ).toHaveValue("40");
  });

  it("starts the only routine at once", async () => {
    const routine = api.gym.addRoutine(HOME);
    const card = await gymCard(await openPanel());

    fireEvent.click(await startButton(card));

    expect(started).toEqual([routine.id]);
  });

  it("asks which routine to start when there are several", async () => {
    api.gym.addRoutine(HOME);
    const core = api.gym.addRoutine({
      name: "Core",
      exercises: [{ exerciseId: PLANK.id, sets: 3, seconds: 40 }],
    });
    const card = await gymCard(await openPanel());

    fireEvent.click(await startButton(card));
    const choice = within(card).getByRole("group", {
      name: "Routine to start",
    });
    fireEvent.click(within(choice).getByRole("button", { name: "Core" }));

    expect(started).toEqual([core.id]);
  });

  it("says so when there is no routine to start", async () => {
    const card = await gymCard(await openPanel());

    fireEvent.click(await startButton(card));

    expect(within(card).getByRole("status")).toHaveTextContent(
      NO_ROUTINE_TO_START,
    );
    expect(started).toEqual([]);
  });
});

describe("the Gym day card of Today", () => {
  it('reads "No workout" on a day without one', async () => {
    renderToday();
    await findDayCards();

    await waitFor(() => {
      expect(dayCard("Gym")).toHaveTextContent("GymNo workout");
    });
    expect(dayCard("Gym")).toHaveAttribute("data-area", "gym");
  });

  it("reads the workout of the day and its sets, and opens the Gym card of the panel", async () => {
    api.gym.addWorkout({ sets: TYPICAL_SETS });
    renderToday();
    await findDayCards();

    await waitFor(() => {
      expect(dayCard("Gym")).toHaveTextContent("GymWorkout9 sets");
    });
    fireEvent.click(
      within(dayCard("Gym")).getByRole("button", { name: "Log workout" }),
    );

    const card = await gymCard(screen.getByRole("dialog", { name: "Log day" }));
    await waitFor(() => {
      expect(card.contains(document.activeElement)).toBe(true);
    });
  });

  it("is the eighth of nine day tiles", async () => {
    renderToday();
    const section = await findDayCards();

    expect(
      within(section)
        .getAllByRole("article")
        .map((card) => within(card).getByRole("heading").textContent),
    ).toEqual([
      "Weight",
      "Sleep",
      "Activity",
      "Heart",
      "Drinks",
      "Social",
      "Learning",
      "Gym",
      "Mood and energy",
    ]);
  });
});
