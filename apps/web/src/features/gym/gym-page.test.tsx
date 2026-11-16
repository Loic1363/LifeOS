import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import type { ChartInsight } from "@lifeos/contracts";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FakeApi } from "../../../test/fake-api";
import { CRUNCH, CURL, PLANK, PUSH_UP } from "../../../test/gym-fixtures";
import { createDataClient, DataProvider } from "../../data";
import { GymPage, NO_ROUTINE_YET, NO_WORKOUT_YET } from "./GymPage";
import { INCOMPLETE_SETS } from "./workout-draft";
import { NOT_SAVED_YET, SAVES_AUTOMATICALLY } from "./WorkoutPanel";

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

function renderGym(): void {
  render(
    <DataProvider client={createDataClient({ retries: 0 })}>
      <GymPage
        autosaveDelayMilliseconds={0}
        onStartRoutine={(routineId) => {
          started.push(routineId);
        }}
      />
    </DataProvider>,
  );
}

const LONGER_THAN_THE_AUTOSAVE_MILLISECONDS = 120;

function idleLongerThanTheAutosave(): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, LONGER_THAN_THE_AUTOSAVE_MILLISECONDS);
  });
}

function type(field: HTMLElement, text: string): void {
  fireEvent.change(field, { target: { value: text } });
}

function routineCard(name: string): Promise<HTMLElement> {
  return screen.findByRole("listitem", { name });
}

async function openWorkoutPanel(): Promise<HTMLElement> {
  const button = await screen.findByRole("button", { name: "Log workout" });
  await waitFor(() => {
    expect(button).toBeEnabled();
  });
  fireEvent.click(button);
  return screen.findByRole("dialog", { name: "Log workout" });
}

function lastWorkoutBody(): Record<string, unknown> {
  const saved = [
    ...api.requestsTo("POST", "/api/gym/workouts"),
    ...api.requests.filter(
      (request) =>
        request.method === "PUT" &&
        request.path.startsWith("/api/gym/workouts/"),
    ),
  ];
  return saved.at(-1)?.body as Record<string, unknown>;
}

beforeEach(() => {
  api = new FakeApi(TODAY);
  api.install();
  started = [];
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the Gym page", () => {
  it("shows the sessions of the week against the target", async () => {
    api.gym.addWorkout({ day: "2026-11-09", sets: TYPICAL_SETS });
    api.gym.addWorkout({ day: "2026-11-11", sets: TYPICAL_SETS });
    api.gym.addWorkout({ day: "2026-11-13", sets: TYPICAL_SETS.slice(0, 2) });
    renderGym();

    expect(await screen.findByText("2 of 3 sessions")).toBeInTheDocument();
    expect(screen.getByText("This week · Mon–Sun")).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "" })).toHaveAttribute(
      "aria-valuetext",
      "2 of 3 sessions",
    );
  });

  it("follows the weekly target of the goals", async () => {
    api.gym.weeklyTarget = 5;
    renderGym();

    expect(await screen.findByText("0 of 5 sessions")).toBeInTheDocument();
  });

  it("says so when there is no routine and no workout yet", async () => {
    renderGym();

    expect(await screen.findByText(NO_ROUTINE_YET)).toBeInTheDocument();
    expect(await screen.findByText(NO_WORKOUT_YET)).toBeInTheDocument();
    expect(screen.queryByText("Per exercise · 12 weeks")).toBeNull();
  });

  it("shows each routine as a card with its figures, its plan, Start, Log and Edit", async () => {
    api.gym.addRoutine(HOME);
    renderGym();

    const card = await routineCard("Home routine");

    expect(card).toHaveTextContent("3 exercises · 9 sets · rest 60 s");
    expect(card).toHaveTextContent("Not done yet");
    expect(
      within(card)
        .getAllByRole("img")
        .map((figure) => figure.getAttribute("aria-label")),
    ).toEqual(["Push-up", "Crunch", "Dumbbell biceps curl"]);
    expect(within(card).getByRole("img", { name: "Push-up" })).toHaveClass(
      "gf-simplified",
      "gf-on-hover",
    );
    expect(card).toHaveAttribute("data-figure-host");
    expect(card).toHaveTextContent("3 × 10 · per arm · 10 kg");
    for (const name of ["Start", "Log", "Edit"]) {
      expect(within(card).getByRole("button", { name })).toBeInTheDocument();
    }
  });

  it("starts the guided mode of a routine from its card", async () => {
    const routine = api.gym.addRoutine(HOME);
    renderGym();

    fireEvent.click(
      within(await routineCard("Home routine")).getByRole("button", {
        name: "Start",
      }),
    );

    expect(started).toEqual([routine.id]);
  });

  it("lists the recent workouts with their date, routine, size and duration", async () => {
    const routine = api.gym.addRoutine(HOME);
    api.gym.addWorkout({
      day: "2026-11-13",
      routineId: routine.id,
      durationSeconds: 1260,
      sets: TYPICAL_SETS,
    });
    api.gym.addWorkout({ day: "2026-11-14", sets: TYPICAL_SETS.slice(0, 4) });
    renderGym();

    const recent = await screen.findByRole("list", { name: "Recent workouts" });
    await waitFor(() => {
      expect(within(recent).getAllByRole("button")).toHaveLength(2);
    });

    expect(
      within(recent)
        .getAllByRole("button")
        .map((row) => row.textContent),
    ).toEqual([
      "Sat 14 NovWorkout2 exercises · 4 sets · —",
      "Fri 13 NovHome routine3 exercises · 9 sets · 21 min",
    ]);
  });

  it("shows the best set and the weekly volume of the exercise chosen", async () => {
    api.gym.addWorkout({ day: "2026-11-04", sets: TYPICAL_SETS });
    api.gym.addWorkout({
      day: "2026-11-13",
      sets: [
        { exerciseId: CURL.id, reps: 8, weightKg: 12 },
        { exerciseId: PLANK.id, seconds: 55 },
      ],
    });
    renderGym();

    const section = (
      await screen.findByRole("heading", { name: "Per exercise · 12 weeks" })
    ).closest("section");
    if (section === null) {
      throw new Error("The progress section is missing");
    }

    expect(section).toHaveTextContent("Best set");
    expect(section).toHaveTextContent("16 reps · 8 per arm · 12 kg on 13 Nov");
    expect(
      within(section).getByRole("img", { name: "Dumbbell biceps curl" }),
    ).toBeInTheDocument();
    expect(section).toHaveTextContent(
      "Dumbbell biceps curl over 12 weeks: 792 kg in 2 weeks with a set. This week 192 kg.",
    );

    fireEvent.change(
      within(section).getByRole("combobox", { name: "Exercise" }),
      {
        target: { value: String(PLANK.id) },
      },
    );

    expect(section).toHaveTextContent("55 s on 13 Nov");
    expect(section).toHaveTextContent("Plank over 12 weeks: 55 s in 1 week");
  });
});

describe("the insight of the weekly volume", () => {
  function volumeSentence(
    exerciseId: number,
    figure: string,
    rest: string,
  ): ChartInsight {
    return {
      chart: "gymVolume",
      exerciseId,
      insight: {
        text: `${figure}${rest}`,
        parts: [
          { text: figure, figure: true },
          { text: rest, figure: false },
        ],
        tone: "good",
        rule: "record",
        period: { kind: "week", key: "2026-W46" },
      },
    };
  }

  it("follows the exercise chosen, with a tick on its week", async () => {
    api.gym.addWorkout({ day: "2026-11-04", sets: TYPICAL_SETS });
    api.gym.addWorkout({
      day: "2026-11-13",
      sets: [
        { exerciseId: CURL.id, reps: 8, weightKg: 12 },
        { exerciseId: PLANK.id, seconds: 55 },
      ],
    });
    api.insights.gym = [
      volumeSentence(CURL.id, "192 kg", " this week, your best in 4 weeks"),
      volumeSentence(PLANK.id, "55 s", " this week, your best in 5 weeks"),
    ];
    renderGym();

    const curl = await screen.findByRole("figure", {
      name: "Weekly volume of Dumbbell biceps curl",
    });
    await waitFor(() => {
      expect(curl.querySelector('[data-part="insight"]')).toHaveTextContent(
        "192 kg this week, your best in 4 weeks",
      );
    });
    expect(curl.querySelectorAll('[data-part="insight-marker"]')).toHaveLength(
      1,
    );
    expect(api.requestsTo("GET", "/api/insights/gym")[0]?.query).toBe(
      `date=${TODAY}`,
    );

    fireEvent.change(screen.getByRole("combobox", { name: "Exercise" }), {
      target: { value: String(PLANK.id) },
    });

    const plank = screen.getByRole("figure", {
      name: "Weekly volume of Plank",
    });
    expect(plank.querySelector('[data-part="insight"]')).toHaveTextContent(
      "55 s this week, your best in 5 weeks",
    );
  });

  it("shows no sentence for an exercise without one", async () => {
    api.gym.addWorkout({ day: "2026-11-04", sets: TYPICAL_SETS });
    api.gym.addWorkout({ day: "2026-11-13", sets: TYPICAL_SETS });
    renderGym();

    const chart = await screen.findByRole("figure", {
      name: /^Weekly volume of /,
    });
    await waitFor(() => {
      expect(api.requestsTo("GET", "/api/insights/gym")).toHaveLength(1);
    });
    expect(chart.querySelector('[data-part="insight"]')).toBeNull();
  });
});

describe("logging a workout after the fact", () => {
  it("logs the typical session from a saved routine in two clicks: Log fills the panel, Done saves it", async () => {
    const routine = api.gym.addRoutine(HOME);
    renderGym();

    fireEvent.click(
      within(await routineCard("Home routine")).getByRole("button", {
        name: "Log",
      }),
    );
    const panel = await screen.findByRole("dialog", { name: "Log workout" });
    await within(panel).findByText("3 exercises · 9 sets");
    expect(within(panel).getByRole("status")).toHaveTextContent(NOT_SAVED_YET);
    await idleLongerThanTheAutosave();
    expect(api.requestsTo("POST", "/api/gym/workouts")).toHaveLength(0);
    fireEvent.click(within(panel).getByRole("button", { name: "Done" }));

    await waitFor(() => {
      expect(api.requestsTo("POST", "/api/gym/workouts")).toHaveLength(1);
    });
    expect(lastWorkoutBody()).toEqual({
      day: TODAY,
      routineId: routine.id,
      start: null,
      durationSeconds: null,
      notes: null,
      sets: TYPICAL_SETS.map((set) => ({
        seconds: null,
        weightKg: null,
        ...set,
      })),
    });
    expect(api.gym.storedWorkouts()[0]?.totals).toEqual({
      exercises: 3,
      sets: 9,
      reps: 114,
      holdSeconds: 0,
      loadKg: 600,
    });
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });
    expect(await screen.findByText("1 of 3 sessions")).toBeInTheDocument();
  });

  it.each([
    ["the close button", "Close the workout panel"],
    ["Escape", null],
    ["the backdrop", "backdrop"],
  ])(
    "stores nothing when a routine is chosen and the panel is closed with %s",
    async (_way, control) => {
      api.gym.addRoutine(HOME);
      renderGym();
      const panel = await openWorkoutPanel();
      fireEvent.click(
        await within(panel).findByRole("button", { name: "Home routine" }),
      );
      await within(panel).findByText("3 exercises · 9 sets");
      expect(within(panel).getByRole("status")).toHaveTextContent(
        NOT_SAVED_YET,
      );
      expect(
        within(panel).queryByRole("button", { name: "Remove workout" }),
      ).toBeNull();

      if (control === null) {
        fireEvent.keyDown(document, { key: "Escape" });
      } else if (control === "backdrop") {
        fireEvent.click(screen.getByTestId("panel-backdrop"));
      } else {
        fireEvent.click(within(panel).getByRole("button", { name: control }));
      }

      await waitFor(() => {
        expect(screen.queryByRole("dialog")).toBeNull();
      });
      await idleLongerThanTheAutosave();
      expect(api.requestsTo("POST", "/api/gym/workouts")).toHaveLength(0);
      expect(api.gym.storedWorkouts()).toHaveLength(0);
    },
  );

  it("saves a chosen routine at the first edit, and then says that changes save automatically", async () => {
    api.gym.addRoutine(HOME);
    renderGym();
    const panel = await openWorkoutPanel();
    fireEvent.click(
      await within(panel).findByRole("button", { name: "Home routine" }),
    );
    await within(panel).findByText("3 exercises · 9 sets");
    await idleLongerThanTheAutosave();
    expect(api.gym.storedWorkouts()).toHaveLength(0);

    type(
      within(panel).getByRole("textbox", { name: "Reps, set 1 of Push-up" }),
      "12",
    );

    await waitFor(() => {
      expect(api.gym.storedWorkouts()).toHaveLength(1);
    });
    expect(api.gym.storedWorkouts()[0]?.sets[0]?.reps).toBe(12);
    expect(api.gym.storedWorkouts()[0]?.sets).toHaveLength(9);
    expect(within(panel).getByText(SAVES_AUTOMATICALLY)).toBeInTheDocument();
    expect(within(panel).queryByText(NOT_SAVED_YET)).toBeNull();
    fireEvent.click(
      within(panel).getByRole("button", { name: "Close the workout panel" }),
    );
    await idleLongerThanTheAutosave();
    expect(api.requestsTo("POST", "/api/gym/workouts")).toHaveLength(1);
  });

  it("saves a chosen routine once at Done, and not again", async () => {
    api.gym.addRoutine(HOME);
    renderGym();
    const panel = await openWorkoutPanel();
    fireEvent.click(
      await within(panel).findByRole("button", { name: "Home routine" }),
    );
    await within(panel).findByText("3 exercises · 9 sets");

    fireEvent.click(within(panel).getByRole("button", { name: "Done" }));

    await waitFor(() => {
      expect(api.gym.storedWorkouts()).toHaveLength(1);
    });
    await idleLongerThanTheAutosave();
    expect(api.requestsTo("POST", "/api/gym/workouts")).toHaveLength(1);
    expect(api.requestsTo("PUT")).toHaveLength(0);
  });

  it("shows each exercise with its 64 px figure and its sets as rows", async () => {
    api.gym.addRoutine(HOME);
    renderGym();
    fireEvent.click(
      within(await routineCard("Home routine")).getByRole("button", {
        name: "Log",
      }),
    );
    const panel = await screen.findByRole("dialog", { name: "Log workout" });
    const curls = await within(panel).findByRole("region", {
      name: "Dumbbell biceps curl",
    });

    expect(
      within(curls).getByRole("img", { name: "Dumbbell biceps curl" }),
    ).toHaveAttribute("data-size", "sm");
    expect(within(curls).getAllByRole("listitem")).toHaveLength(3);
    expect(
      within(curls).getByRole("textbox", {
        name: "Reps per arm, set 1 of Dumbbell biceps curl",
      }),
    ).toHaveValue("10");
    expect(
      within(curls).getByRole("textbox", {
        name: "Weight, set 1 of Dumbbell biceps curl",
      }),
    ).toHaveValue("10");
    expect(
      within(panel).queryByRole("textbox", {
        name: "Weight, set 1 of Push-up",
      }),
    ).toBeNull();
  });

  it("starts a routine again with the weights and repetitions of its last workout", async () => {
    const routine = api.gym.addRoutine(HOME);
    api.gym.addWorkout({
      day: "2026-11-13",
      routineId: routine.id,
      sets: [
        { exerciseId: PUSH_UP.id, reps: 9 },
        { exerciseId: PUSH_UP.id, reps: 7 },
        { exerciseId: CURL.id, reps: 10, weightKg: 12 },
      ],
    });
    renderGym();

    const card = await routineCard("Home routine");
    expect(card).toHaveTextContent("Last done 13 Nov");
    fireEvent.click(within(card).getByRole("button", { name: "Log" }));
    const panel = await screen.findByRole("dialog", { name: "Log workout" });
    await within(panel).findByText("3 exercises · 6 sets");

    const values = (label: string) =>
      within(panel)
        .getAllByRole("textbox", { name: new RegExp(`^${label}, set`) })
        .map((field) => (field as HTMLInputElement).value);
    expect(values("Reps")).toEqual(["9", "7", "10", "10", "10"]);
    expect(values("Reps per arm")).toEqual(["10"]);
    expect(values("Weight")).toEqual(["12"]);
  });

  it("offers the routines to start from, then adds exercises one by one", async () => {
    api.gym.addRoutine(HOME);
    renderGym();
    const panel = await openWorkoutPanel();

    expect(
      await within(panel).findByRole("button", { name: "Home routine" }),
    ).toBeInTheDocument();
    fireEvent.change(
      await within(panel).findByRole("combobox", { name: "Add exercise" }),
      { target: { value: String(PLANK.id) } },
    );
    const plank = await within(panel).findByRole("region", { name: "Plank" });
    type(
      within(plank).getByRole("textbox", { name: "Seconds, set 1 of Plank" }),
      "40",
    );

    await waitFor(() => {
      expect(lastWorkoutBody()).toMatchObject({
        routineId: null,
        sets: [{ exerciseId: PLANK.id, reps: null, seconds: 40 }],
      });
    });
    expect(
      within(panel).queryByRole("button", { name: "Home routine" }),
    ).toBeNull();
  });

  it('repeats the previous set with "Add set"', async () => {
    renderGym();
    const panel = await openWorkoutPanel();
    fireEvent.change(
      await within(panel).findByRole("combobox", { name: "Add exercise" }),
      { target: { value: String(CURL.id) } },
    );
    const curls = await within(panel).findByRole("region", {
      name: "Dumbbell biceps curl",
    });
    type(
      within(curls).getByRole("textbox", {
        name: "Reps per arm, set 1 of Dumbbell biceps curl",
      }),
      "10",
    );
    type(
      within(curls).getByRole("textbox", {
        name: "Weight, set 1 of Dumbbell biceps curl",
      }),
      "12,5",
    );
    fireEvent.click(within(curls).getByRole("button", { name: "Add set" }));

    expect(
      within(curls).getByRole("textbox", {
        name: "Weight, set 2 of Dumbbell biceps curl",
      }),
    ).toHaveValue("12,5");
    await waitFor(() => {
      expect(lastWorkoutBody()["sets"]).toEqual([
        { exerciseId: CURL.id, reps: 10, seconds: null, weightKg: 12.5 },
        { exerciseId: CURL.id, reps: 10, seconds: null, weightKg: 12.5 },
      ]);
    });
  });

  it("holds an unfinished set back and says why", async () => {
    renderGym();
    const panel = await openWorkoutPanel();
    fireEvent.change(
      await within(panel).findByRole("combobox", { name: "Add exercise" }),
      { target: { value: String(CURL.id) } },
    );
    type(
      await within(panel).findByRole("textbox", {
        name: "Reps per arm, set 1 of Dumbbell biceps curl",
      }),
      "10",
    );

    expect(within(panel).getByText(INCOMPLETE_SETS)).toBeInTheDocument();
    expect(api.requestsTo("POST", "/api/gym/workouts")).toHaveLength(0);
  });

  it("asks before it removes a set, in the panel", async () => {
    api.gym.addRoutine(HOME);
    renderGym();
    fireEvent.click(
      within(await routineCard("Home routine")).getByRole("button", {
        name: "Log",
      }),
    );
    const panel = await screen.findByRole("dialog", { name: "Log workout" });
    const pushUps = await within(panel).findByRole("region", {
      name: "Push-up",
    });

    fireEvent.click(
      within(pushUps).getByRole("button", { name: "Remove set 3 of Push-up" }),
    );
    expect(
      within(pushUps).getByRole("group", { name: "Remove this set?" }),
    ).toBeInTheDocument();
    fireEvent.click(within(pushUps).getByRole("button", { name: "Cancel" }));
    expect(within(pushUps).getAllByRole("listitem")).toHaveLength(3);

    fireEvent.click(
      within(pushUps).getByRole("button", { name: "Remove set 3 of Push-up" }),
    );
    fireEvent.click(within(pushUps).getByRole("button", { name: "Remove" }));

    expect(within(pushUps).getAllByRole("listitem")).toHaveLength(2);
    await waitFor(() => {
      expect(lastWorkoutBody()["sets"]).toHaveLength(8);
    });
  });

  it("takes an optional start time, a duration in minutes and notes", async () => {
    api.gym.addRoutine(HOME);
    renderGym();
    fireEvent.click(
      within(await routineCard("Home routine")).getByRole("button", {
        name: "Log",
      }),
    );
    const panel = await screen.findByRole("dialog", { name: "Log workout" });
    await within(panel).findByText("3 exercises · 9 sets");

    type(within(panel).getByRole("textbox", { name: "Duration" }), "20");
    type(within(panel).getByRole("textbox", { name: "Notes" }), "Felt strong");

    await waitFor(() => {
      expect(lastWorkoutBody()).toMatchObject({
        durationSeconds: 1200,
        notes: "Felt strong",
      });
    });
  });

  it("opens a recent workout to edit it, and asks before it removes it", async () => {
    api.gym.addWorkout({ day: "2026-11-14", sets: TYPICAL_SETS });
    renderGym();

    fireEvent.click(
      await screen.findByRole("button", {
        name: /^Open the workout of Sat 14 Nov/,
      }),
    );
    const panel = await screen.findByRole("dialog", { name: "Log workout" });
    expect(panel).toHaveTextContent("Sat 14 Nov");
    type(
      within(panel).getByRole("textbox", { name: "Reps, set 1 of Push-up" }),
      "12",
    );
    await waitFor(() => {
      expect(api.gym.storedWorkouts()[0]?.sets[0]?.reps).toBe(12);
    });
    expect(api.requestsTo("POST", "/api/gym/workouts")).toHaveLength(0);

    fireEvent.click(
      within(panel).getByRole("button", { name: "Remove workout" }),
    );
    expect(api.gym.storedWorkouts()).toHaveLength(1);
    fireEvent.click(within(panel).getByRole("button", { name: "Remove" }));

    await waitFor(() => {
      expect(api.gym.storedWorkouts()).toHaveLength(0);
    });
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });
  });

  it("adds a custom exercise with the neutral figure from the panel", async () => {
    renderGym();
    const panel = await openWorkoutPanel();
    fireEvent.change(
      await within(panel).findByRole("combobox", { name: "Add exercise" }),
      { target: { value: "new" } },
    );
    const form = within(panel).getByRole("group", { name: "New exercise" });
    type(within(form).getByRole("textbox", { name: "Exercise name" }), "Lunge");
    fireEvent.change(within(form).getByRole("combobox", { name: "Measure" }), {
      target: { value: "reps_per_side" },
    });
    fireEvent.click(within(form).getByRole("button", { name: "Add exercise" }));

    const lunge = await within(panel).findByRole("region", { name: "Lunge" });
    expect(
      within(lunge).getByRole("img", { name: "Lunge, no drawing" }),
    ).toHaveAttribute("data-figure", "neutral");
    expect(
      within(lunge).getByRole("textbox", {
        name: "Reps per side, set 1 of Lunge",
      }),
    ).toBeInTheDocument();
    expect(api.requestsTo("POST", "/api/gym/exercises")[0]?.body).toEqual({
      name: "Lunge",
      measure: "reps_per_side",
      load: "bodyweight",
    });
  });
});

describe("routines", () => {
  it("creates a routine with its exercises in order, planned sets and rest", async () => {
    renderGym();
    fireEvent.click(await screen.findByRole("button", { name: "New routine" }));
    const panel = await screen.findByRole("dialog", { name: "New routine" });

    type(within(panel).getByRole("textbox", { name: "Routine name" }), "Core");
    type(
      within(panel).getByRole("textbox", { name: "Rest between sets" }),
      "45",
    );
    for (const exercise of [PLANK, CURL]) {
      fireEvent.change(
        await within(panel).findByRole("combobox", { name: "Add exercise" }),
        { target: { value: String(exercise.id) } },
      );
    }
    type(
      within(panel).getByRole("textbox", { name: "Seconds of Plank" }),
      "40",
    );
    type(
      within(panel).getByRole("textbox", {
        name: "Reps per arm of Dumbbell biceps curl",
      }),
      "10",
    );
    type(
      within(panel).getByRole("textbox", {
        name: "Weight of Dumbbell biceps curl",
      }),
      "12",
    );
    fireEvent.click(
      within(panel).getByRole("button", {
        name: "Move Dumbbell biceps curl up",
      }),
    );
    fireEvent.click(within(panel).getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(api.requestsTo("POST", "/api/gym/routines")[0]?.body).toEqual({
        name: "Core",
        restSeconds: 45,
        exercises: [
          {
            exerciseId: CURL.id,
            sets: 3,
            reps: 10,
            seconds: null,
            weightKg: 12,
          },
          {
            exerciseId: PLANK.id,
            sets: 3,
            reps: null,
            seconds: 40,
            weightKg: null,
          },
        ],
      });
    });
    expect(await routineCard("Core")).toHaveTextContent(
      "2 exercises · 6 sets · rest 45 s",
    );
  });

  it("does not save an unfinished routine and says what is missing", async () => {
    renderGym();
    fireEvent.click(await screen.findByRole("button", { name: "New routine" }));
    const panel = await screen.findByRole("dialog", { name: "New routine" });

    fireEvent.click(within(panel).getByRole("button", { name: "Save" }));

    expect(within(panel).getByRole("status")).toHaveTextContent(
      "Name the routine",
    );
    expect(api.requestsTo("POST", "/api/gym/routines")).toHaveLength(0);
  });

  it("edits a routine and deletes it after a confirmation", async () => {
    const routine = api.gym.addRoutine(HOME);
    renderGym();

    fireEvent.click(
      within(await routineCard("Home routine")).getByRole("button", {
        name: "Edit",
      }),
    );
    const panel = await screen.findByRole("dialog", { name: "Edit routine" });
    type(
      within(panel).getByRole("textbox", { name: "Routine name" }),
      "Evening routine",
    );
    fireEvent.click(within(panel).getByRole("button", { name: "Save" }));
    expect(await routineCard("Evening routine")).toBeInTheDocument();

    fireEvent.click(
      within(await routineCard("Evening routine")).getByRole("button", {
        name: "Edit",
      }),
    );
    const again = await screen.findByRole("dialog", { name: "Edit routine" });
    fireEvent.click(
      within(again).getByRole("button", { name: "Delete routine" }),
    );
    expect(api.gym.storedRoutines()).toHaveLength(1);
    fireEvent.click(within(again).getByRole("button", { name: "Delete" }));

    await waitFor(() => {
      expect(api.gym.storedRoutines()).toHaveLength(0);
    });
    expect(
      api.requestsTo("DELETE", `/api/gym/routines/${String(routine.id)}`),
    ).toHaveLength(1);
    expect(await screen.findByText(NO_ROUTINE_YET)).toBeInTheDocument();
  });

  it("reorders the routines from their cards", async () => {
    const home = api.gym.addRoutine(HOME);
    const core = api.gym.addRoutine({
      name: "Core",
      exercises: [{ exerciseId: PLANK.id, sets: 3, seconds: 40 }],
    });
    renderGym();

    const second = await routineCard("Core");
    expect(
      within(second).getByRole("button", { name: "Move Core later" }),
    ).toBeDisabled();
    fireEvent.click(
      within(second).getByRole("button", { name: "Move Core earlier" }),
    );

    await waitFor(() => {
      expect(api.gym.storedRoutines().map((routine) => routine.id)).toEqual([
        core.id,
        home.id,
      ]);
    });
    expect(api.requestsTo("PUT", "/api/gym/routines/order")[0]?.body).toEqual({
      routineIds: [core.id, home.id],
    });
  });
});
