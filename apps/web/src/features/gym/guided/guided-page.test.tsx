import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FakeApi } from "../../../../test/fake-api";
import { CRUNCH, CURL, PLANK, PUSH_UP } from "../../../../test/gym-fixtures";
import { createDataClient, DataProvider } from "../../../data";
import {
  ALL_SETS_DONE,
  GuidedPage,
  ROUTINE_NOT_LOADED,
  SET_INCOMPLETE,
  WORKOUT_NOT_SAVED,
  WORKOUT_SAVED,
} from "./GuidedPage";
import type { WakeLockProvider } from "./use-screen-wake-lock";

const TODAY = "2026-11-15";
const START = Date.parse("2026-11-15T17:30:00Z");
const SECOND = 1000;

const HOME = {
  name: "Home routine",
  exercises: [
    { exerciseId: PUSH_UP.id, sets: 3, reps: 8 },
    { exerciseId: CRUNCH.id, sets: 3, reps: 10 },
    { exerciseId: CURL.id, sets: 3, reps: 10, weightKg: 10 },
  ],
};

let api: FakeApi;
let clock: number;
let closed: number;
let routineId: number;

const now = (): Date => new Date(clock);

function renderGuided(
  wakeLock: () => WakeLockProvider | null = () => null,
  id: number = routineId,
): void {
  render(
    <DataProvider client={createDataClient({ retries: 0 })}>
      <GuidedPage
        routineId={id}
        now={now}
        wakeLock={wakeLock}
        onClose={() => {
          closed += 1;
        }}
      />
    </DataProvider>,
  );
}

function current(): Promise<HTMLElement> {
  return screen.findByRole("region", { name: "Current exercise" });
}

function rest(): Promise<HTMLElement> {
  return screen.findByRole("region", { name: "Rest" });
}

async function doneSet(): Promise<void> {
  fireEvent.click(
    within(await current()).getByRole("button", { name: "Done set" }),
  );
}

async function skipRest(): Promise<void> {
  fireEvent.click(within(await rest()).getByRole("button", { name: "Skip" }));
}

async function doSets(count: number): Promise<void> {
  for (let set = 0; set < count; set++) {
    clock += 20 * SECOND;
    await doneSet();
    const pause = screen.queryByRole("region", { name: "Rest" });
    if (pause !== null) {
      fireEvent.click(within(pause).getByRole("button", { name: "Skip" }));
    }
  }
}

function type(field: HTMLElement, text: string): void {
  fireEvent.change(field, { target: { value: text } });
}

function savedWorkouts(): readonly Record<string, unknown>[] {
  return api
    .requestsTo("POST", "/api/gym/workouts")
    .map((request) => request.body as Record<string, unknown>);
}

beforeEach(() => {
  api = new FakeApi(TODAY);
  api.install();
  clock = START;
  closed = 0;
  routineId = api.gym.addRoutine(HOME).id;
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the guided view of a routine", () => {
  it("shows the first exercise with its animated 240 px figure, its set and the planned amount", async () => {
    renderGuided();
    const exercise = await current();

    expect(screen.getByText("Home routine")).toBeInTheDocument();
    expect(
      within(exercise).getByRole("heading", { name: "Push-up" }),
    ).toBeInTheDocument();
    expect(exercise).toHaveTextContent("Exercise 1 of 3");
    expect(exercise).toHaveTextContent("Set 1 of 3");
    const figure = within(exercise).getByRole("img", { name: "Push-up" });
    expect(figure).toHaveAttribute("data-size", "lg");
    expect(figure).toHaveClass("gf-always");
    expect(figure).not.toHaveClass("gf-simplified");
    expect(within(exercise).getByRole("textbox", { name: "Reps" })).toHaveValue(
      "8",
    );
    expect(
      within(exercise).queryByRole("textbox", { name: "Weight" }),
    ).toBeNull();
    expect(
      within(exercise).getByRole("button", { name: "Done set" }),
    ).toBeInTheDocument();
  });

  it("shows no sidebar and no top bar: it fills the screen on its own", async () => {
    renderGuided();
    await current();

    expect(screen.queryByRole("navigation")).toBeNull();
    expect(screen.queryByRole("search")).toBeNull();
  });

  it("rests after a set, with the timer, +15 s and Skip, and names what comes next", async () => {
    renderGuided();
    await doneSet();
    const pause = await rest();

    expect(
      within(pause).getByRole("timer", { name: "Rest, 60 seconds left" }),
    ).toHaveTextContent("1min00s");
    expect(pause).toHaveTextContent("Next: Push-up · Set 2 of 3 · 8 reps");
    expect(within(pause).getByRole("img", { name: "Push-up" })).not.toHaveClass(
      "gf-always",
    );

    fireEvent.click(within(pause).getByRole("button", { name: "+15 s" }));
    expect(
      within(pause).getByRole("timer", { name: "Rest, 75 seconds left" }),
    ).toHaveTextContent("1min15s");

    fireEvent.click(within(pause).getByRole("button", { name: "Skip" }));
    expect(await current()).toHaveTextContent("Set 2 of 3");
  });

  it("draws the rest timer with the fixed-width digits of the alcohol-free timer", async () => {
    renderGuided();
    await doneSet();

    const timer = within(await rest()).getByRole("timer");
    expect(timer).toHaveAttribute("data-figures", "tabular");
    expect(timer.querySelectorAll("[data-unit]")).toHaveLength(2);
  });

  it("brings the next set up by itself at the end of the rest", async () => {
    renderGuided();
    await doneSet();
    await rest();

    clock += 61 * SECOND;

    await waitFor(() => {
      expect(screen.queryByRole("region", { name: "Rest" })).toBeNull();
    });
    expect(await current()).toHaveTextContent("Set 2 of 3");
  });

  it("keeps the right time when the tab comes back from the background", async () => {
    renderGuided();
    await doneSet();
    const pause = await rest();

    clock += 20 * SECOND;
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });

    expect(
      within(pause).getByRole("timer", { name: "Rest, 40 seconds left" }),
    ).toHaveTextContent("0min40s");

    clock += 45 * SECOND;
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });

    expect(await current()).toHaveTextContent("Set 2 of 3");
  });

  it("lets the repetitions and the weight be changed before the set is done", async () => {
    const curls = api.gym.addRoutine({
      name: "Arms",
      exercises: [{ exerciseId: CURL.id, sets: 2, reps: 10, weightKg: 10 }],
    });
    renderGuided(undefined, curls.id);
    const exercise = await current();

    expect(exercise).toHaveTextContent("20 reps · 10 per arm · 10 kg");
    type(within(exercise).getByRole("textbox", { name: "Reps per arm" }), "9");
    type(within(exercise).getByRole("textbox", { name: "Weight" }), "12");
    expect(exercise).toHaveTextContent("18 reps · 9 per arm · 12 kg");
    await doneSet();
    await skipRest();

    expect(
      within(await current()).getByRole("textbox", { name: "Weight" }),
    ).toHaveValue("12");
    expect(
      within(await current()).getByRole("textbox", { name: "Reps per arm" }),
    ).toHaveValue("10");
  });

  it("does not validate a set that is not filled in", async () => {
    renderGuided();
    const exercise = await current();

    type(within(exercise).getByRole("textbox", { name: "Reps" }), "");
    await doneSet();

    expect(within(exercise).getByRole("status")).toHaveTextContent(
      SET_INCOMPLETE,
    );
    expect(screen.queryByRole("region", { name: "Rest" })).toBeNull();
  });

  it("shows the progress of the routine and offers to finish at any time", async () => {
    renderGuided();
    await doSets(2);

    expect(screen.getByText(/^2 of 9 sets done/)).toBeInTheDocument();
    expect(
      screen.getByRole("progressbar", { name: "Sets done" }),
    ).toHaveAttribute("aria-valuetext", "2 of 9 sets done");
    expect(screen.getByRole("button", { name: "Finish" })).toBeEnabled();
  });

  it("starts a routine again with the weights and repetitions of its last workout", async () => {
    api.gym.addWorkout({
      day: "2026-11-13",
      routineId,
      sets: [
        { exerciseId: PUSH_UP.id, reps: 11 },
        { exerciseId: CURL.id, reps: 10, weightKg: 12 },
      ],
    });
    renderGuided();

    const exercise = await current();
    expect(within(exercise).getByRole("textbox", { name: "Reps" })).toHaveValue(
      "11",
    );
    expect(exercise).toHaveTextContent("Set 1 of 1");
  });

  it("says so when the routine cannot be loaded", async () => {
    renderGuided(undefined, 999);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      ROUTINE_NOT_LOADED,
    );
    fireEvent.click(screen.getByRole("button", { name: "Leave" }));
    expect(closed).toBe(1);
  });
});

describe("finishing a guided routine", () => {
  it("goes through the typical session and saves it with a summary", async () => {
    renderGuided();
    await current();
    await doSets(9);

    const ending = await screen.findByRole("region", { name: ALL_SETS_DONE });
    clock = START + 21 * 60 * SECOND;
    fireEvent.click(within(ending).getByRole("button", { name: "Finish" }));

    const summary = await screen.findByRole("region", { name: WORKOUT_SAVED });
    expect(savedWorkouts()).toEqual([
      {
        routineId,
        start: "18:30",
        durationSeconds: 1260,
        notes: null,
        sets: [
          ...[1, 2, 3].map(() => ({
            exerciseId: PUSH_UP.id,
            reps: 8,
            seconds: null,
            weightKg: null,
          })),
          ...[1, 2, 3].map(() => ({
            exerciseId: CRUNCH.id,
            reps: 10,
            seconds: null,
            weightKg: null,
          })),
          ...[1, 2, 3].map(() => ({
            exerciseId: CURL.id,
            reps: 10,
            seconds: null,
            weightKg: 10,
          })),
        ],
      },
    ]);
    expect(
      within(summary)
        .getAllByRole("term")
        .map((term) => term.textContent),
    ).toEqual(["Exercises", "Sets", "Total reps", "Load lifted", "Duration"]);
    expect(
      within(summary)
        .getAllByRole("definition")
        .map((definition) => definition.textContent),
    ).toEqual(["3", "9", "114", "600 kg", "21 min"]);
    expect(
      within(summary).getByRole("list", { name: "Sets done" }),
    ).toHaveTextContent("Dumbbell biceps curl20 reps · 10 per arm · 10 kg");
    expect(screen.queryByRole("button", { name: "Leave" })).toBeNull();

    fireEvent.click(within(summary).getByRole("button", { name: "Close" }));
    expect(closed).toBe(1);
  });

  it("saves only the sets actually done when finished early, with the time held", async () => {
    const core = api.gym.addRoutine({
      name: "Core",
      exercises: [
        { exerciseId: PLANK.id, sets: 3, seconds: 40 },
        { exerciseId: CRUNCH.id, sets: 3, reps: 10 },
      ],
    });
    renderGuided(undefined, core.id);
    await current();
    await doSets(2);

    fireEvent.click(screen.getByRole("button", { name: "Finish" }));
    const summary = await screen.findByRole("region", { name: WORKOUT_SAVED });

    expect(savedWorkouts()[0]?.["sets"]).toHaveLength(2);
    expect(
      within(summary)
        .getAllByRole("definition")
        .map((definition) => definition.textContent),
    ).toEqual(["1", "2", "0", "1 min 20 s", "0 kg", "40 s"]);
  });

  it("asks whether to save the sets done when the routine is left mid-way", async () => {
    renderGuided();
    await doSets(2);

    fireEvent.click(screen.getByRole("button", { name: "Leave" }));
    const question = screen.getByRole("group", { name: "Leave the routine" });
    expect(question).toHaveTextContent("Save the 2 sets done?");
    expect(closed).toBe(0);

    fireEvent.click(
      within(question).getByRole("button", { name: "Keep going" }),
    );
    expect(
      screen.queryByRole("group", { name: "Leave the routine" }),
    ).toBeNull();
    expect(await current()).toHaveTextContent("Set 3 of 3");

    fireEvent.click(screen.getByRole("button", { name: "Leave" }));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    await screen.findByRole("region", { name: WORKOUT_SAVED });
    expect(savedWorkouts()[0]?.["sets"]).toHaveLength(2);
  });

  it("discards the sets done when asked, without saving anything", async () => {
    renderGuided();
    await doSets(1);

    fireEvent.click(screen.getByRole("button", { name: "Leave" }));
    fireEvent.click(screen.getByRole("button", { name: "Discard" }));

    expect(closed).toBe(1);
    expect(savedWorkouts()).toEqual([]);
  });

  it("leaves at once before the first set, without a question", async () => {
    renderGuided();
    await current();

    fireEvent.click(screen.getByRole("button", { name: "Leave" }));

    expect(closed).toBe(1);
    expect(savedWorkouts()).toEqual([]);
  });

  it("says so and keeps the sets when the workout cannot be saved", async () => {
    api.gym.failingRoutes = ["POST /gym/workouts"];
    renderGuided();
    await doSets(1);

    fireEvent.click(screen.getByRole("button", { name: "Finish" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      WORKOUT_NOT_SAVED,
    );
    api.gym.failingRoutes = [];
    fireEvent.click(screen.getByRole("button", { name: "Finish" }));
    await screen.findByRole("region", { name: WORKOUT_SAVED });
    expect(api.gym.storedWorkouts()).toHaveLength(1);
  });
});

describe("the screen during a guided routine", () => {
  it("is kept awake, and released once the workout is saved", async () => {
    const release = vi.fn(() => Promise.resolve());
    const request = vi.fn(() => Promise.resolve({ release }));
    renderGuided(() => ({ request }));
    await current();

    await waitFor(() => {
      expect(request).toHaveBeenCalledWith("screen");
    });
    expect(release).not.toHaveBeenCalled();

    await doSets(1);
    fireEvent.click(screen.getByRole("button", { name: "Finish" }));
    await screen.findByRole("region", { name: WORKOUT_SAVED });

    await waitFor(() => {
      expect(release).toHaveBeenCalledTimes(1);
    });
  });

  it("is asked again when the tab becomes visible", async () => {
    const request = vi.fn(() =>
      Promise.resolve({ release: () => Promise.resolve() }),
    );
    renderGuided(() => ({ request }));
    await current();
    await waitFor(() => {
      expect(request).toHaveBeenCalledTimes(1);
    });

    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });

    await waitFor(() => {
      expect(request).toHaveBeenCalledTimes(2);
    });
  });

  it("goes on when the browser refuses or does not know the wake lock", async () => {
    const request = vi.fn(() => Promise.reject(new Error("Not allowed")));
    renderGuided(() => ({ request }));

    await doSets(1);
    expect(await current()).toHaveTextContent("Set 2 of 3");
    expect(request).toHaveBeenCalled();
  });
});
