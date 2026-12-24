import type { CalendarDateText } from "@lifeos/contracts";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { useState, type ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FakeApi } from "../../../test/fake-api";
import { automaticOccurrence } from "../../../test/fake-calendar-api";
import {
  NARROW_VIEWPORT_WIDTH,
  WIDE_VIEWPORT_WIDTH,
  setViewportWidth,
} from "../../../test/viewport";
import { createDataClient, DataProvider } from "../../data";
import {
  PLANS_TODAY,
  gymPlan,
  planOccurrence,
  sheetsPlan,
  stretchingPlan,
  timeOfTheWeek,
  vacuumPlan,
} from "../plans/plan-samples";
import {
  CalendarPage,
  NOTHING_PLANNED,
  PERIODS_HEADING,
  ROUTINES_HIDDEN_NOTE,
} from "./CalendarPage";
import { CalendarPanelProvider } from "./CalendarPanelProvider";
import type { CalendarView } from "./calendar-view";
import { ANY_DAY, NOTHING_THAT_DAY } from "./DayDetails";
import { ROUTINES_FILTER_KEY, ROUTINES_HIDDEN } from "./routines-filter";

const TODAY = PLANS_TODAY;
const TUESDAY = "2026-11-17";
const WEDNESDAY_MORNING = new Date("2026-11-18T10:42:00Z");

const MEETING = {
  calendarId: 2,
  title: "Team meeting",
  allDay: false,
  startDate: TUESDAY,
  startTime: "10:00",
  endDate: TUESDAY,
  endTime: "11:00",
} as const;

interface Place {
  readonly view: CalendarView;
  readonly date: CalendarDateText | null;
  readonly openDay: CalendarDateText | null;
}

let api: FakeApi;

function Harness({ start }: { start: Place }): ReactElement {
  const [place, setPlace] = useState(start);
  const [client] = useState(() => createDataClient({ retries: 0 }));
  return (
    <DataProvider client={client}>
      <CalendarPanelProvider>
        <CalendarPage
          view={place.view}
          date={place.date}
          openDay={place.openDay}
          onNavigate={(view, date, openDay) => {
            setPlace({ view, date, openDay });
          }}
        />
      </CalendarPanelProvider>
    </DataProvider>
  );
}

function renderPage(
  view: CalendarView = "month",
  date: CalendarDateText | null = null,
  openDay: CalendarDateText | null = null,
): void {
  render(<Harness start={{ view, date, openDay }} />);
}

function period(): HTMLElement {
  return screen.getByRole("group", { name: "Period" });
}

function dayButton(day: string): HTMLElement {
  return screen.getByRole("button", { name: new RegExp(`^${day}, \\d+ item`) });
}

function dayCell(day: string): HTMLElement {
  const cell = dayButton(day).parentElement;
  if (cell === null) {
    throw new Error(`The day ${day} has no cell`);
  }
  return cell;
}

function entriesOf(day: string): readonly (string | null)[] {
  return within(dayCell(day))
    .queryAllByRole("listitem")
    .map((entry) => entry.getAttribute("aria-label"));
}

async function findEntry(label: string): Promise<HTMLElement> {
  return screen.findByRole("listitem", { name: label });
}

function openDay(day: string): void {
  fireEvent.click(dayButton(day));
}

function dayPanel(title: string): HTMLElement {
  return screen.getByRole("dialog", { name: title });
}

function rowsOf(panel: HTMLElement, group: string): readonly string[] {
  return within(within(panel).getByRole("region", { name: group }))
    .getAllByRole("listitem")
    .map((row) => row.textContent);
}

function rail(week: string): HTMLElement {
  return screen.getByRole("list", {
    name: `${PERIODS_HEADING}, week of ${week}`,
  });
}

function type(panel: HTMLElement, label: string, text: string): void {
  fireEvent.change(within(panel).getByLabelText(label), {
    target: { value: text },
  });
}

function typeTime(panel: HTMLElement, label: string, text: string): void {
  const field = within(panel).getByLabelText(label);
  fireEvent.change(field, { target: { value: text } });
  fireEvent.blur(field);
}

async function calendarsLoaded(): Promise<void> {
  await waitFor(() => {
    expect(screen.getByRole("button", { name: "New event" })).toBeEnabled();
  });
}

async function openNewEvent(): Promise<HTMLElement> {
  await calendarsLoaded();
  fireEvent.click(screen.getByRole("button", { name: "New event" }));
  return screen.getByRole("dialog", { name: "New event" });
}

async function openTimedEvent(): Promise<HTMLElement> {
  const panel = await openNewEvent();
  fireEvent.click(within(panel).getByRole("radio", { name: "Timed" }));
  return panel;
}

async function openStoredEvent(): Promise<HTMLElement> {
  await screen.findAllByRole("listitem", {
    name: "Team meeting, 10:00, Professional",
  });
  openDay("Tue 17 Nov");
  fireEvent.click(
    within(dayPanel("Tue 17 Nov 2026")).getByRole("button", {
      name: "Edit Team meeting",
    }),
  );
  return screen.findByRole("dialog", { name: "Edit event" });
}

function fillTuesday(): void {
  api.calendar.addEvent(MEETING);
  api.calendar.automaticOccurrences = [
    automaticOccurrence("outings", "Coffee with Sarah", TUESDAY),
    automaticOccurrence("workouts", "Core", TUESDAY, {
      allDay: false,
      startTime: "19:00",
      endTime: "19:20",
    }),
    automaticOccurrence("runs", "Run", TUESDAY, {
      allDay: false,
      startTime: "07:30",
      endTime: "08:14",
      run: { distanceM: 8200, durationSeconds: 2640, paceSecondsPerKm: 322 },
    }),
  ];
  api.calendar.routines = [
    planOccurrence({
      dueOn: TUESDAY,
      state: "done",
      doneOn: TUESDAY,
      resolvedBy: "manual",
      actions: ["reset"],
    }),
  ];
}

const TUESDAY_IN_ORDER = [
  "Vacuum, Routines, Done on Tue 17 Nov",
  "Team meeting, 10:00, Professional",
  "Coffee with Sarah, Outings",
  "Run, 07:30, Runs",
  "Core, 19:00, Workouts",
];

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(WEDNESDAY_MORNING);
  setViewportWidth(WIDE_VIEWPORT_WIDTH);
  window.localStorage.clear();
  api = new FakeApi(TODAY);
  api.install();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

describe("the calendar toolbar", () => {
  it("opens on the month, with the period, its arrows and Today, the Routines switch and the two New buttons", () => {
    renderPage();

    expect(
      screen.getByRole("heading", { level: 1, name: "Calendar" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "View: Month" }),
    ).toBeInTheDocument();
    expect(period()).toHaveTextContent("November 2026");
    expect(
      within(period())
        .getAllByRole("button")
        .map((button) => button.getAttribute("aria-label")),
    ).toEqual(["Previous", "Next", "Go to today"]);
    expect(screen.getByRole("switch", { name: "Routines" })).toBeChecked();
    expect(screen.queryByText(ROUTINES_HIDDEN_NOTE)).toBeNull();
    expect(
      screen.getByRole("button", { name: "New routine" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "New event" })).toHaveAttribute(
      "data-variant",
      "primary",
    );
    expect(screen.getByTestId("month-weeks")).toBeInTheDocument();
  });

  it("moves by a month, and back to today", () => {
    renderPage();

    fireEvent.click(within(period()).getByRole("button", { name: "Next" }));
    expect(period()).toHaveTextContent("December 2026");

    fireEvent.click(within(period()).getByRole("button", { name: "Previous" }));
    fireEvent.click(within(period()).getByRole("button", { name: "Previous" }));
    expect(period()).toHaveTextContent("October 2026");

    fireEvent.click(
      within(period()).getByRole("button", { name: "Go to today" }),
    );
    expect(period()).toHaveTextContent("November 2026");
  });

  it("moves by a week in the week view", () => {
    renderPage("week");

    expect(period()).toHaveTextContent("16 – 22 Nov 2026");
    fireEvent.click(within(period()).getByRole("button", { name: "Next" }));
    expect(period()).toHaveTextContent("23 – 29 Nov 2026");
    fireEvent.click(
      within(period()).getByRole("button", { name: "Go to today" }),
    );
    expect(period()).toHaveTextContent("16 – 22 Nov 2026");
  });

  it("offers the month and the week, and no other view", () => {
    renderPage();

    fireEvent.click(screen.getByRole("button", { name: "View: Month" }));
    expect(
      screen.getAllByRole("option").map((option) => option.textContent),
    ).toEqual(["Month", "Week"]);
    fireEvent.click(screen.getByRole("option", { name: "Week" }));

    expect(period()).toHaveTextContent("16 – 22 Nov 2026");
    expect(screen.getByTestId("week-columns")).toBeInTheDocument();
    expect(screen.queryByTestId("month-weeks")).toBeNull();
    expect(screen.queryByTestId("now-line")).toBeNull();
    expect(screen.queryByRole("group", { name: "All day" })).toBeNull();
  });

  it("asks for the occurrences of the whole weeks of the month, or of the week shown", async () => {
    renderPage();

    await waitFor(() => {
      expect(
        api.requestsTo("GET", "/api/calendar/occurrences").at(-1)?.query,
      ).toBe("from=2026-10-26&to=2026-12-06");
    });
    fireEvent.click(screen.getByRole("button", { name: "View: Month" }));
    fireEvent.click(screen.getByRole("option", { name: "Week" }));

    await waitFor(() => {
      expect(
        api.requestsTo("GET", "/api/calendar/occurrences").at(-1)?.query,
      ).toBe("from=2026-11-16&to=2026-11-22");
    });
  });

  it("says when the calendar could not be loaded, and retries", async () => {
    api.offline = true;
    renderPage();

    expect(
      await screen.findByText("Couldn't load the calendar"),
    ).toBeInTheDocument();

    api.offline = false;
    api.calendar.addEvent(MEETING);
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));

    expect(
      await findEntry("Team meeting, 10:00, Professional"),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(
        screen.queryByText("Couldn't load the calendar"),
      ).not.toBeInTheDocument();
    });
  });
});

describe("the month view", () => {
  it("lists what a day holds by name, a routine with its state first, in the colour of its calendar", async () => {
    api.calendar.addEvent(MEETING);
    api.plans.plans = [gymPlan()];
    api.calendar.routines = [
      planOccurrence({ dueOn: TUESDAY, state: "missed", actions: ["done"] }),
    ];
    renderPage();
    const meeting = await findEntry("Team meeting, 10:00, Professional");

    expect(entriesOf("Tue 17 Nov")).toEqual([
      "Vacuum, Routines, Missed",
      "Team meeting, 10:00, Professional",
    ]);
    expect(meeting).toHaveTextContent("10:00Team meeting");
    expect(
      within(dayCell("Tue 17 Nov")).getByRole("listitem", {
        name: "Vacuum, Routines, Missed",
      }),
    ).toHaveAttribute("data-state", "missed");
    expect(entriesOf("Wed 18 Nov")).toEqual([
      "Home routine, 18:30, Routines, Planned",
    ]);
    expect(dayButton("Tue 17 Nov")).toHaveAccessibleName("Tue 17 Nov, 2 items");
  });

  it("shows +N on a day that holds more than fits, and opens the day with everything", async () => {
    fillTuesday();
    renderPage();
    await findEntry("Vacuum, Routines, Done on Tue 17 Nov");

    expect(entriesOf("Tue 17 Nov").slice(0, 2)).toEqual(
      TUESDAY_IN_ORDER.slice(0, 2),
    );
    expect(within(dayCell("Tue 17 Nov")).getByTestId("more")).toHaveTextContent(
      "+3",
    );
    expect(dayButton("Tue 17 Nov")).toHaveAccessibleName("Tue 17 Nov, 5 items");

    openDay("Tue 17 Nov");

    expect(
      within(dayPanel("Tue 17 Nov 2026"))
        .getAllByRole("listitem")
        .map((row) => row.getAttribute("aria-label")),
    ).toEqual(TUESDAY_IN_ORDER);
  });

  it("marks today, tints a Belgian holiday and tells the days of the other months apart", async () => {
    api.calendar.automaticOccurrences = [
      automaticOccurrence("belgianHolidays", "Armistice Day", "2026-11-11"),
    ];
    renderPage();
    await findEntry("Armistice Day, Belgian holidays");

    expect(dayButton("Wed 18 Nov")).toHaveAttribute("aria-current", "date");
    expect(dayCell("Wed 18 Nov")).toHaveAttribute("data-today", "true");
    expect(dayCell("Tue 17 Nov")).toHaveAttribute("data-today", "false");
    expect(dayCell("Wed 11 Nov")).toHaveAttribute("data-holiday", "true");
    expect(dayCell("Tue 10 Nov")).toHaveAttribute("data-holiday", "false");
    expect(dayCell("Mon 26 Oct")).toHaveAttribute("data-outside", "true");
    expect(dayCell("Sun 6 Dec")).toHaveAttribute("data-outside", "true");
    expect(dayCell("Sun 1 Nov")).toHaveAttribute("data-outside", "false");
  });

  it("shows the weight of a day beside its number when it was really logged", async () => {
    api.setDay(TUESDAY, { weightKg: 82.4 });
    api.setDay("2026-11-16", { weightKg: 82.6, weightEstimated: true });
    renderPage();

    await waitFor(() => {
      expect(dayCell("Tue 17 Nov")).toHaveTextContent("82.4 kg");
    });
    expect(dayCell("Mon 16 Nov")).not.toHaveTextContent("kg");
  });

  it("shows the period of a frequency routine beside every week it covers, with its progress, and opens today from it", async () => {
    api.plans.plans = [stretchingPlan(), sheetsPlan()];
    renderPage();
    const stretching = await screen.findByRole("button", {
      name: "Stretching, 1 of 3 times, this week",
    });

    expect(stretching).toHaveTextContent("Stretching1/3");
    expect(stretching).toHaveAttribute("data-standing", "open");
    expect(
      within(rail("Mon 16 Nov"))
        .getAllByRole("button")
        .map((chip) => chip.getAttribute("aria-label")),
    ).toEqual([
      "Change the sheets, 0 of 1 time, until sun 22 nov",
      "Stretching, 1 of 3 times, this week",
    ]);
    expect(
      within(rail("Mon 9 Nov"))
        .getAllByRole("button")
        .map((chip) => chip.textContent),
    ).toEqual(["Change the sheets0/1"]);
    expect(within(rail("Mon 23 Nov")).queryAllByRole("button")).toEqual([]);

    fireEvent.click(stretching);

    expect(dayPanel("Wed 18 Nov 2026")).toBeInTheDocument();
  });

  it("has no rail while no frequency routine has a period in the month", async () => {
    api.calendar.addEvent(MEETING);
    renderPage();
    await findEntry("Team meeting, 10:00, Professional");

    expect(screen.queryByText(PERIODS_HEADING)).toBeNull();
    expect(screen.queryByRole("list", { name: /week of/ })).toBeNull();
  });
});

describe("the week view", () => {
  it("shows a column per day with everything of each day, in the fixed order, the entries with a time first", async () => {
    fillTuesday();
    renderPage("week");
    await findEntry("Vacuum, Routines, Done on Tue 17 Nov");

    expect(
      [
        "Mon 16",
        "Tue 17",
        "Wed 18",
        "Thu 19",
        "Fri 20",
        "Sat 21",
        "Sun 22",
      ].map((heading) => screen.getByText(heading).textContent),
    ).toHaveLength(7);
    expect(entriesOf("Tue 17 Nov")).toEqual(TUESDAY_IN_ORDER);
    expect(within(dayCell("Tue 17 Nov")).queryByTestId("more")).toBeNull();
    expect(dayButton("Wed 18 Nov")).toHaveAttribute("aria-current", "date");
    expect(dayCell("Wed 18 Nov")).toHaveTextContent(NOTHING_PLANNED);
  });

  it("names every routine of a day on its own line, never folded into one", async () => {
    api.calendar.routines = [
      planOccurrence({ planId: 11, title: "Tidy the room", dueOn: TUESDAY }),
      planOccurrence({ planId: 12, title: "Water the plants", dueOn: TUESDAY }),
      planOccurrence({ planId: 13, title: "Clean", dueOn: TUESDAY }),
      planOccurrence({ planId: 14, title: "Laundry", dueOn: TUESDAY }),
    ];
    renderPage("week");
    await findEntry("Clean, Routines, Planned");

    expect(entriesOf("Tue 17 Nov")).toEqual([
      "Clean, Routines, Planned",
      "Laundry, Routines, Planned",
      "Tidy the room, Routines, Planned",
      "Water the plants, Routines, Planned",
    ]);
  });

  it("shows the weekly progress of a frequency routine above the days, and a done time on the day it was done", async () => {
    api.plans.plans = [stretchingPlan()];
    api.plans.settled = [
      timeOfTheWeek({
        planId: 7,
        category: "other",
        title: "Stretching",
        dueOn: "2026-11-16",
        state: "done",
        doneOn: "2026-11-16",
        shownOn: "2026-11-16",
        resolvedBy: "manual",
        actions: ["reset"],
      }),
    ];
    renderPage("week");
    const strip = await screen.findByRole("region", { name: PERIODS_HEADING });

    expect(
      within(strip).getByRole("button", {
        name: "Stretching, 1 of 3 times, this week",
      }),
    ).toHaveTextContent("Stretching1/3");
    expect(entriesOf("Mon 16 Nov")).toEqual([
      "Stretching, Routines, Done on Mon 16 Nov",
    ]);
    expect(
      screen.getAllByRole("listitem", { name: /^Stretching, Routines/ }),
    ).toHaveLength(1);
  });

  it("shows the weight of a day in its heading", async () => {
    api.setDay(TUESDAY, { weightKg: 82.4 });
    renderPage("week");

    await waitFor(() => {
      expect(dayCell("Tue 17 Nov")).toHaveTextContent("Tue 1782.4 kg");
    });
  });
});

describe("the Routines filter", () => {
  beforeEach(() => {
    api.calendar.addEvent(MEETING);
    api.plans.plans = [vacuumPlan(), stretchingPlan()];
  });

  it("hides every routine and every period when switched off, says so, and shows them again", async () => {
    renderPage("week");
    await findEntry("Vacuum, Routines, Planned");

    fireEvent.click(screen.getByRole("switch", { name: "Routines" }));

    expect(screen.getByText(ROUTINES_HIDDEN_NOTE)).toBeInTheDocument();
    expect(screen.queryByRole("listitem", { name: /Routines/ })).toBeNull();
    expect(screen.queryByRole("region", { name: PERIODS_HEADING })).toBeNull();
    expect(entriesOf("Tue 17 Nov")).toEqual([
      "Team meeting, 10:00, Professional",
    ]);
    expect(dayButton("Wed 18 Nov")).toHaveAccessibleName("Wed 18 Nov, 0 items");

    fireEvent.click(screen.getByRole("switch", { name: "Routines" }));

    expect(screen.queryByText(ROUTINES_HIDDEN_NOTE)).toBeNull();
    expect(entriesOf("Wed 18 Nov")).toEqual(["Vacuum, Routines, Planned"]);
    expect(
      screen.getByRole("region", { name: PERIODS_HEADING }),
    ).toBeInTheDocument();
  });

  it("is remembered by the browser, and shown as off on the next visit", async () => {
    renderPage("week");
    await findEntry("Vacuum, Routines, Planned");
    expect(window.localStorage.getItem(ROUTINES_FILTER_KEY)).toBeNull();

    fireEvent.click(screen.getByRole("switch", { name: "Routines" }));
    expect(window.localStorage.getItem(ROUTINES_FILTER_KEY)).toBe(
      ROUTINES_HIDDEN,
    );
    screen.getByRole("switch", {
      name: "Routines",
    }).ownerDocument.body.innerHTML = "";
    renderPage("week");
    await findEntry("Team meeting, 10:00, Professional");

    expect(screen.getByRole("switch", { name: "Routines" })).not.toBeChecked();
    expect(screen.getByText(ROUTINES_HIDDEN_NOTE)).toBeInTheDocument();
    expect(screen.queryByRole("listitem", { name: /Routines/ })).toBeNull();
  });

  it("keeps the routines whatever the calendars are: hidden calendars hide their events only", async () => {
    api.calendar.calendars = api.calendar.calendars.map((calendar) => ({
      ...calendar,
      visible: false,
    }));
    renderPage("week");

    expect(await findEntry("Vacuum, Routines, Planned")).toBeInTheDocument();
    expect(
      screen.queryByRole("listitem", { name: /^Team meeting/ }),
    ).toBeNull();
    expect(
      screen.getByRole("button", {
        name: "Stretching, 1 of 3 times, this week",
      }),
    ).toBeInTheDocument();
  });
});

describe("the day panel", () => {
  it("opens from a day with everything of it under its headings, each with its details, and closes", async () => {
    fillTuesday();
    api.setDay(TUESDAY, { weightKg: 82.4 });
    renderPage();
    await findEntry("Vacuum, Routines, Done on Tue 17 Nov");

    openDay("Tue 17 Nov");
    const panel = dayPanel("Tue 17 Nov 2026");

    expect(
      within(panel)
        .getAllByRole("heading", { level: 3 })
        .map((heading) => heading.textContent),
    ).toEqual(["Routines", "Events", "Outings", "Workouts and runs", "Weight"]);
    expect(rowsOf(panel, "Routines on Tue 17 Nov 2026")).toEqual([
      "VacuumAny time of the day · Done on Tue 17 NovUndo",
    ]);
    expect(rowsOf(panel, "Events on Tue 17 Nov 2026")).toEqual([
      "Team meeting10:00–11:00 · Professional",
    ]);
    expect(rowsOf(panel, "Outings on Tue 17 Nov 2026")).toEqual([
      "Coffee with SarahAll day · Outings",
    ]);
    expect(rowsOf(panel, "Workouts and runs on Tue 17 Nov 2026")).toEqual([
      "Run07:30–08:14 · 8.2 km · 5:22 /km · 44 min · Runs",
      "Core19:00–19:20 · Workouts",
    ]);
    expect(
      within(panel).getByRole("region", { name: "Weight" }),
    ).toHaveTextContent("82.4 kg");
    expect(
      within(panel)
        .getAllByRole("button")
        .map(
          (button) => button.getAttribute("aria-label") ?? button.textContent,
        )
        .slice(0, 3),
    ).toEqual(["Close the day", "New event", "New routine"]);

    fireEvent.click(
      within(panel).getByRole("button", { name: "Close the day" }),
    );

    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("says that nothing is on an empty day, and still offers to create", () => {
    renderPage();

    openDay("Thu 19 Nov");
    const panel = dayPanel("Thu 19 Nov 2026");

    expect(panel).toHaveTextContent(NOTHING_THAT_DAY);
    expect(
      within(panel).getByRole("button", { name: "New event" }),
    ).toBeInTheDocument();
    expect(
      within(panel).getByRole("button", { name: "New routine" }),
    ).toBeInTheDocument();
  });

  it("opens on the day given by the address", async () => {
    api.calendar.addEvent(MEETING);
    renderPage("week", TUESDAY, TUESDAY);

    expect(
      await within(dayPanel("Tue 17 Nov 2026")).findByRole("button", {
        name: "Edit Team meeting",
      }),
    ).toBeInTheDocument();
  });

  it("marks a routine as done from its day, then undoes it", async () => {
    api.plans.plans = [vacuumPlan()];
    renderPage();
    await findEntry("Vacuum, Routines, Planned");
    openDay("Wed 18 Nov");
    const panel = dayPanel("Wed 18 Nov 2026");

    fireEvent.click(within(panel).getByRole("button", { name: "Done" }));

    expect(
      await within(panel).findByRole("listitem", {
        name: "Vacuum, Routines, Done on Wed 18 Nov",
      }),
    ).toHaveAttribute("data-state", "done");
    expect(api.plans.requestsOf("PUT").at(-1)).toMatchObject({
      path: `/plans/1/occurrences/${TODAY}`,
      body: { action: "done", doneOn: TODAY },
    });
    expect(entriesOf("Wed 18 Nov")).toEqual([
      "Vacuum, Routines, Done on Wed 18 Nov",
    ]);

    fireEvent.click(
      within(panel).getByRole("button", { name: "Undo for Vacuum" }),
    );

    expect(
      await within(panel).findByRole("listitem", {
        name: "Vacuum, Routines, Planned",
      }),
    ).toBeInTheDocument();
  });

  it("declines a routine from its day", async () => {
    api.plans.plans = [vacuumPlan()];
    renderPage();
    await findEntry("Vacuum, Routines, Planned");
    openDay("Wed 18 Nov");
    const panel = dayPanel("Wed 18 Nov 2026");

    fireEvent.click(
      within(panel).getByRole("button", { name: "Decline Vacuum" }),
    );

    expect(
      await within(panel).findByRole("listitem", {
        name: "Vacuum, Routines, Declined",
      }),
    ).toHaveAttribute("data-state", "declined");
    expect(api.plans.requestsOf("PUT").at(-1)?.body).toMatchObject({
      action: "decline",
    });
  });

  it("postpones a routine from its day, which moves to the day chosen", async () => {
    api.plans.plans = [vacuumPlan()];
    renderPage();
    await findEntry("Vacuum, Routines, Planned");
    openDay("Wed 18 Nov");
    const panel = dayPanel("Wed 18 Nov 2026");

    fireEvent.click(
      within(panel).getByRole("button", { name: "Postpone Vacuum" }),
    );
    expect(within(panel).getByLabelText("Postpone to")).toHaveValue(
      "2026-11-19",
    );
    fireEvent.click(within(panel).getByRole("button", { name: "Move" }));

    expect(
      await findEntry("Vacuum, Routines, Postponed from Wed 18 Nov"),
    ).toBeInTheDocument();
    expect(entriesOf("Thu 19 Nov")).toEqual([
      "Vacuum, Routines, Postponed from Wed 18 Nov",
    ]);
    expect(entriesOf("Wed 18 Nov")).toEqual([]);
    expect(panel).toHaveTextContent(NOTHING_THAT_DAY);
    expect(api.plans.requestsOf("PUT").at(-1)?.body).toMatchObject({
      action: "postpone",
      to: "2026-11-19",
    });
  });

  it("lists the periods that hold the day with their progress, and settles a time on that day with Done", async () => {
    api.plans.plans = [stretchingPlan()];
    renderPage();
    await screen.findByRole("button", {
      name: "Stretching, 1 of 3 times, this week",
    });
    openDay("Tue 17 Nov");
    const panel = dayPanel("Tue 17 Nov 2026");
    const periods = within(panel).getByRole("region", { name: ANY_DAY });
    const row = within(periods).getByRole("listitem", {
      name: "Stretching, 1 of 3 times",
    });

    expect(row).toHaveTextContent("StretchingThis week: 1 of 3 times");
    expect(
      within(row).getByRole("progressbar", { name: "Progress of Stretching" }),
    ).toHaveAttribute("aria-valuetext", "1 of 3 times");
    expect(
      within(row)
        .getAllByRole("button")
        .map((button) => button.textContent),
    ).toEqual(["Done", "Another day", "Decline"]);

    fireEvent.click(within(row).getByRole("button", { name: "Done" }));

    expect(
      await within(panel).findByRole("listitem", {
        name: "Stretching, 2 of 3 times",
      }),
    ).toBeInTheDocument();
    expect(api.plans.requestsOf("PUT").at(-1)).toMatchObject({
      path: "/plans/7/occurrences/2026-11-17",
      body: { action: "done", doneOn: TUESDAY },
    });
    expect(rowsOf(panel, "Routines on Tue 17 Nov 2026")).toEqual([
      "StretchingAny time of the day · Done on Tue 17 NovUndo",
    ]);
    expect(entriesOf("Tue 17 Nov")).toEqual([
      "Stretching, Routines, Done on Tue 17 Nov",
    ]);
  });

  it("settles a time on today when Done is asked from a day still to come", async () => {
    api.plans.plans = [stretchingPlan()];
    renderPage();
    await screen.findByRole("button", {
      name: "Stretching, 1 of 3 times, this week",
    });
    openDay("Fri 20 Nov");

    fireEvent.click(
      within(dayPanel("Fri 20 Nov 2026")).getByRole("button", { name: "Done" }),
    );

    await waitFor(() => {
      expect(api.plans.requestsOf("PUT").at(-1)?.body).toMatchObject({
        action: "done",
        doneOn: TODAY,
      });
    });
  });

  it("opens an event to edit it; an outing, a run and a holiday are only read", async () => {
    fillTuesday();
    renderPage();
    await findEntry("Vacuum, Routines, Done on Tue 17 Nov");
    openDay("Tue 17 Nov");
    const panel = dayPanel("Tue 17 Nov 2026");

    expect(
      within(panel)
        .getAllByRole("button", { name: /^Edit / })
        .map((button) => button.getAttribute("aria-label")),
    ).toEqual(["Edit Team meeting"]);

    fireEvent.click(
      within(panel).getByRole("button", { name: "Edit Team meeting" }),
    );

    expect(
      await screen.findByRole("dialog", { name: "Edit event" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("dialog", { name: "Tue 17 Nov 2026" }),
    ).toBeNull();
  });
});

describe("creating from a day", () => {
  it("starts an all-day event on the day opened, in the default calendar", async () => {
    renderPage();
    await calendarsLoaded();
    openDay("Tue 17 Nov");

    fireEvent.click(
      within(dayPanel("Tue 17 Nov 2026")).getByRole("button", {
        name: "New event",
      }),
    );
    const panel = screen.getByRole("dialog", { name: "New event" });

    expect(within(panel).getByLabelText("Start date")).toHaveValue(TUESDAY);
    expect(within(panel).getByLabelText("End date")).toHaveValue(TUESDAY);
    expect(within(panel).getByRole("radio", { name: "All day" })).toBeChecked();
    expect(
      within(panel).getByRole("radio", { name: "My calendar" }),
    ).toBeChecked();

    type(panel, "Title", "Dentist");
    fireEvent.click(within(panel).getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(entriesOf("Tue 17 Nov")).toEqual(["Dentist, My calendar"]);
    });
    expect(
      await within(dayPanel("Tue 17 Nov 2026")).findByRole("button", {
        name: "Edit Dentist",
      }),
    ).toBeInTheDocument();
  });

  it("starts a routine on fixed days with the weekday of the day opened, shows its next five dates, and lists it at once", async () => {
    renderPage();
    openDay("Fri 20 Nov");

    fireEvent.click(
      within(dayPanel("Fri 20 Nov 2026")).getByRole("button", {
        name: "New routine",
      }),
    );
    const form = screen.getByRole("dialog", { name: "New routine" });

    expect(
      within(within(form).getByRole("group", { name: "Days" }))
        .getAllByRole("button")
        .filter((day) => day.getAttribute("aria-pressed") === "true")
        .map((day) => day.getAttribute("aria-label")),
    ).toEqual(["Friday"]);
    expect(
      within(form).getByRole("radio", { name: "On fixed days" }),
    ).toBeChecked();
    type(form, "Name", "Yoga");
    expect(within(form).getByTestId("sentence")).toHaveTextContent(
      "Yoga, every Friday",
    );
    const next = await within(form).findByRole("region", {
      name: "Next dates",
    });
    expect(
      within(next)
        .getAllByRole("listitem")
        .map((line) => line.textContent),
    ).toEqual([
      "Fri 20 Nov 2026",
      "Fri 27 Nov 2026",
      "Fri 4 Dec 2026",
      "Fri 11 Dec 2026",
      "Fri 18 Dec 2026",
    ]);
    fireEvent.click(within(form).getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(entriesOf("Fri 20 Nov")).toEqual(["Yoga, Routines, Planned"]);
    });
    expect(api.plans.requestsOf("POST")[0]?.body).toMatchObject({
      name: "Yoga",
      rhythm: { kind: "weekdays", weekdays: [5] },
    });
    expect(
      await within(dayPanel("Fri 20 Nov 2026")).findByRole("listitem", {
        name: "Yoga, Routines, Planned",
      }),
    ).toBeInTheDocument();
  });

  it("creates a routine a number of times a week from the toolbar, which shows at once beside its week", async () => {
    renderPage();

    fireEvent.click(screen.getByRole("button", { name: "New routine" }));
    const form = screen.getByRole("dialog", { name: "New routine" });
    expect(
      within(within(form).getByRole("group", { name: "Days" }))
        .getAllByRole("button")
        .filter((day) => day.getAttribute("aria-pressed") === "true")
        .map((day) => day.getAttribute("aria-label")),
    ).toEqual(["Wednesday"]);
    type(form, "Name", "Stretching");
    fireEvent.click(
      within(form).getByRole("radio", { name: "A number of times" }),
    );
    expect(within(form).getByTestId("sentence")).toHaveTextContent(
      "Stretching, 3 times a week",
    );
    expect(
      await within(form).findByRole("region", { name: "Next periods" }),
    ).toHaveTextContent("16 – 22 Nov 2026: 3 times");
    fireEvent.click(within(form).getByRole("button", { name: "Save" }));

    expect(
      await screen.findByRole("button", {
        name: "Stretching, 0 of 3 times, this week",
      }),
    ).toBeInTheDocument();
    expect(
      within(rail("Mon 16 Nov"))
        .getAllByRole("button")
        .map((chip) => chip.textContent),
    ).toEqual(["Stretching0/3"]);
  });
});

describe("creating an event", () => {
  it("starts an all-day event today from the New event button, focused on the title", async () => {
    renderPage();
    const panel = await openNewEvent();

    expect(within(panel).getByLabelText("Title")).toHaveFocus();
    expect(within(panel).getByLabelText("Start date")).toHaveValue(TODAY);
    expect(within(panel).getByRole("radio", { name: "All day" })).toBeChecked();
    expect(within(panel).queryByLabelText("Start time")).toBeNull();
    expect(
      within(panel).getByRole("radio", { name: "My calendar" }),
    ).toBeChecked();
    expect(within(panel).getByRole("radio", { name: "Never" })).toBeChecked();
    expect(
      within(panel).queryByRole("button", { name: "Delete" }),
    ).not.toBeInTheDocument();
  });

  it("starts on the day shown when today is not in the period", async () => {
    renderPage("week", "2026-11-25");
    const panel = await openNewEvent();

    expect(within(panel).getByLabelText("Start date")).toHaveValue(
      "2026-11-25",
    );
  });

  it("puts a new event in the default calendar wherever it sits in the list, even hidden", async () => {
    api.calendar.calendars = [...api.calendar.calendars]
      .reverse()
      .map((calendar) =>
        calendar.isDefault
          ? { ...calendar, name: "Home", visible: false }
          : calendar,
      );
    renderPage();
    const panel = await openNewEvent();

    expect(within(panel).getByRole("radio", { name: "Home" })).toBeChecked();

    type(panel, "Title", "Dentist");
    fireEvent.click(within(panel).getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(
        api.requestsTo("POST", "/api/calendar/events")[0]?.body,
      ).toMatchObject({ calendarId: 1, title: "Dentist" });
    });
  });

  it("saves a timed event and lists it on its day with its time first", async () => {
    renderPage();
    const panel = await openTimedEvent();

    type(panel, "Title", "Dentist");
    fireEvent.click(within(panel).getByRole("radio", { name: "Professional" }));
    typeTime(panel, "Start time", "14:00");
    type(panel, "Event notes", "Bring the insurance card");
    fireEvent.click(within(panel).getByRole("button", { name: "Save" }));

    expect(await findEntry("Dentist, 14:00, Professional")).toHaveTextContent(
      "14:00Dentist",
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(api.requestsTo("POST", "/api/calendar/events")[0]?.body).toEqual({
      calendarId: 2,
      title: "Dentist",
      notes: "Bring the insurance card",
      allDay: false,
      dayOff: false,
      startDate: TODAY,
      startTime: "14:00",
      endDate: TODAY,
      endTime: "15:00",
      recurrence: null,
    });
  });

  it("offers a day off on an all-day event only, and saves it", async () => {
    renderPage();
    const panel = await openTimedEvent();

    expect(within(panel).queryByRole("switch", { name: "Day off" })).toBeNull();

    fireEvent.click(within(panel).getByRole("radio", { name: "All day" }));
    type(panel, "Title", "Leave");
    const dayOff = within(panel).getByRole("switch", { name: "Day off" });
    expect(dayOff).not.toBeChecked();
    fireEvent.click(dayOff);
    expect(dayOff).toBeChecked();
    expect(panel).toHaveTextContent("All day · Day off");
    fireEvent.click(within(panel).getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(
        api.requestsTo("POST", "/api/calendar/events")[0]?.body,
      ).toMatchObject({ title: "Leave", allDay: true, dayOff: true });
    });
  });

  it("asks to add a calendar first when there is none", async () => {
    api.calendar.calendars = [];
    renderPage();
    await calendarsLoaded();

    fireEvent.click(screen.getByRole("button", { name: "New event" }));

    expect(
      screen.getByRole("dialog", { name: "New calendar" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("dialog", { name: "New event" })).toBeNull();
  });

  it("shows the field errors on Save and does not send an incomplete event", async () => {
    renderPage();
    const panel = await openTimedEvent();

    typeTime(panel, "End time", "08:00");
    fireEvent.click(within(panel).getByRole("button", { name: "Save" }));

    expect(
      within(panel)
        .getAllByRole("alert")
        .map((alert) => alert.textContent),
    ).toEqual(["Give the event a title", "Must be after the start"]);
    expect(api.requestsTo("POST")).toHaveLength(0);

    type(panel, "Title", "Lunch");
    typeTime(panel, "End time", "13:00");

    expect(within(panel).queryByRole("alert")).not.toBeInTheDocument();
  });

  it("takes its times on 24 hours in text fields, never the time input of the browser", async () => {
    renderPage();
    const panel = await openTimedEvent();

    for (const label of ["Start time", "End time"]) {
      const field = within(panel).getByLabelText(label);
      expect(field).toHaveAttribute("inputmode", "numeric");
      expect(field).toHaveAttribute("placeholder", "HH:MM");
      expect(field).not.toHaveAttribute("type", "time");
    }
    expect(within(panel).getByLabelText("Start time")).toHaveValue("09:00");

    typeTime(panel, "Start time", "1830");

    expect(within(panel).getByLabelText("Start time")).toHaveValue("18:30");
    expect(within(panel).getByLabelText("End time")).toHaveValue("19:30");
    expect(panel).toHaveTextContent("Wed 18 Nov · 18:30–19:30");
  });

  it("refuses a time that does not exist, says why, and keeps the last valid one", async () => {
    renderPage();
    const panel = await openTimedEvent();

    typeTime(panel, "End time", "25:99");

    expect(within(panel).getByRole("alert")).toHaveTextContent(
      "Use HH:MM, from 00:00 to 23:59",
    );
    expect(within(panel).getByLabelText("End time")).toHaveValue("10:00");

    type(panel, "Title", "Dentist");
    fireEvent.click(within(panel).getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(
        api.requestsTo("POST", "/api/calendar/events")[0]?.body,
      ).toMatchObject({ startTime: "09:00", endTime: "10:00" });
    });
  });

  it("saves the time just typed with Ctrl+Enter from the time field", async () => {
    renderPage();
    const panel = await openTimedEvent();
    type(panel, "Title", "Dentist");
    const end = within(panel).getByLabelText("End time");

    fireEvent.change(end, { target: { value: "16:45" } });
    fireEvent.keyDown(end, { key: "Enter", ctrlKey: true });

    await waitFor(() => {
      expect(
        api.requestsTo("POST", "/api/calendar/events")[0]?.body,
      ).toMatchObject({ startTime: "09:00", endTime: "16:45" });
    });
  });

  it("does not save with Ctrl+Enter while the typed time is refused", async () => {
    renderPage();
    const panel = await openTimedEvent();
    type(panel, "Title", "Dentist");
    const end = within(panel).getByLabelText("End time");

    fireEvent.change(end, { target: { value: "99" } });
    fireEvent.keyDown(end, { key: "Enter", ctrlKey: true });

    expect(within(panel).getByRole("alert")).toHaveTextContent(
      "Use HH:MM, from 00:00 to 23:59",
    );
    expect(api.requestsTo("POST")).toHaveLength(0);
    expect(screen.getByRole("dialog", { name: "New event" })).toBe(panel);
  });

  it("saves with Enter in the title and with Ctrl+Enter anywhere", async () => {
    renderPage();
    const panel = await openNewEvent();

    type(panel, "Title", "Lunch");
    fireEvent.keyDown(within(panel).getByLabelText("Event notes"), {
      key: "Enter",
    });
    expect(api.requestsTo("POST")).toHaveLength(0);

    fireEvent.keyDown(within(panel).getByLabelText("Event notes"), {
      key: "Enter",
      ctrlKey: true,
    });

    await waitFor(() => {
      expect(api.requestsTo("POST", "/api/calendar/events")).toHaveLength(1);
    });
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });

    fireEvent.click(screen.getByRole("button", { name: "New event" }));
    const second = screen.getByRole("dialog", { name: "New event" });
    type(second, "Title", "Coffee");
    fireEvent.keyDown(within(second).getByLabelText("Title"), { key: "Enter" });

    await waitFor(() => {
      expect(api.requestsTo("POST", "/api/calendar/events")).toHaveLength(2);
    });
  });

  it("asks before discarding changes, and closes at once without any", async () => {
    renderPage();
    const panel = await openNewEvent();

    type(panel, "Title", "Lunch");
    fireEvent.keyDown(document, { key: "Escape" });

    expect(within(panel).getByRole("alert")).toHaveTextContent(
      "Discard changes?",
    );

    fireEvent.click(
      within(panel).getByRole("button", { name: "Keep editing" }),
    );
    expect(within(panel).getByLabelText("Title")).toHaveValue("Lunch");

    fireEvent.click(within(panel).getByRole("button", { name: "Cancel" }));
    fireEvent.click(within(panel).getByRole("button", { name: "Discard" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(api.requestsTo("POST")).toHaveLength(0);

    fireEvent.click(screen.getByRole("button", { name: "New event" }));
    fireEvent.keyDown(document, { key: "Escape" });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("shows what the API refuses under its field", async () => {
    renderPage();
    const panel = await openNewEvent();
    api.calendar.refuseNextSave([
      {
        path: "endDate",
        message: "must be at most 31 days after the start date",
      },
    ]);

    type(panel, "Title", "Lunch");
    fireEvent.click(within(panel).getByRole("button", { name: "Save" }));

    expect(await within(panel).findByRole("alert")).toHaveTextContent(
      "must be at most 31 days after the start date",
    );
  });

  it("says when the event could not be saved", async () => {
    renderPage();
    const panel = await openNewEvent();
    type(panel, "Title", "Lunch");
    api.offline = true;

    fireEvent.click(within(panel).getByRole("button", { name: "Save" }));

    expect(
      await within(panel).findByText("Couldn't save the event"),
    ).toBeInTheDocument();
  });
});

describe("editing an event", () => {
  it("opens the stored event, moves the end with the start and saves the whole series", async () => {
    api.calendar.addEvent({ ...MEETING, recurrence: { frequency: "weekly" } });
    renderPage();
    const panel = await openStoredEvent();

    expect(within(panel).getByLabelText("Title")).toHaveValue("Team meeting");
    expect(within(panel).getByRole("radio", { name: "Weekly" })).toBeChecked();
    expect(within(panel).getByLabelText("Every")).toHaveValue("1");
    expect(panel).toHaveTextContent("Every week");
    expect(panel).toHaveTextContent("Changes apply to the whole series.");

    typeTime(panel, "Start time", "09:30");
    expect(within(panel).getByLabelText("End time")).toHaveValue("10:30");

    type(panel, "Every", "2");
    type(panel, "Until", "2026-12-31");
    expect(panel).toHaveTextContent("Every 2 weeks until 31 Dec 2026");

    fireEvent.click(within(panel).getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(entriesOf("Tue 17 Nov")).toEqual([
        "Team meeting, 09:30, Professional",
      ]);
    });
    expect(entriesOf("Tue 24 Nov")).toEqual([]);
    expect(entriesOf("Tue 1 Dec")).toEqual([
      "Team meeting, 09:30, Professional",
    ]);
    expect(api.calendar.events[0]).toMatchObject({
      startTime: "09:30",
      endTime: "10:30",
      recurrence: { frequency: "weekly", interval: 2, until: "2026-12-31" },
    });
  });

  it("switches to all day and back", async () => {
    api.calendar.addEvent(MEETING);
    renderPage();
    const panel = await openStoredEvent();

    fireEvent.click(within(panel).getByRole("radio", { name: "All day" }));
    expect(within(panel).queryByLabelText("Start time")).toBeNull();
    expect(panel).toHaveTextContent("Tue 17 Nov · All day");

    fireEvent.click(within(panel).getByRole("radio", { name: "Timed" }));
    expect(within(panel).getByLabelText("Start time")).toHaveValue("09:00");
  });

  it("deletes one event after a confirmation", async () => {
    api.calendar.addEvent(MEETING);
    renderPage();
    const panel = await openStoredEvent();

    fireEvent.click(within(panel).getByRole("button", { name: "Delete" }));

    expect(within(panel).getByRole("alert")).toHaveTextContent(
      "Delete this event?",
    );
    expect(api.requestsTo("DELETE")).toHaveLength(0);

    fireEvent.click(
      within(panel).getByRole("button", { name: "Delete event" }),
    );

    await waitFor(() => {
      expect(
        screen.queryByRole("listitem", { name: /^Team meeting/ }),
      ).not.toBeInTheDocument();
    });
    expect(api.calendar.events).toEqual([]);
  });

  it("warns that deleting a recurring event removes the whole series", async () => {
    api.calendar.addEvent({ ...MEETING, recurrence: { frequency: "weekly" } });
    renderPage();
    const panel = await openStoredEvent();

    fireEvent.click(within(panel).getByRole("button", { name: "Delete" }));

    expect(within(panel).getByRole("alert")).toHaveTextContent(
      "Delete the whole series?",
    );

    fireEvent.click(within(panel).getByRole("button", { name: "Keep" }));

    expect(
      within(panel).getByRole("button", { name: "Save" }),
    ).toBeInTheDocument();
  });
});

describe("on a narrow screen", () => {
  beforeEach(() => {
    setViewportWidth(NARROW_VIEWPORT_WIDTH);
  });

  function square(day: string): HTMLElement {
    return screen.getByRole("button", {
      name: new RegExp(`^${day}, \\d+ item`),
    });
  }

  function listedDay(title: string): HTMLElement {
    return screen.getByRole("region", { name: title });
  }

  it("shows the month as squares, and lists today under the grid without a panel", async () => {
    api.plans.plans = [vacuumPlan()];
    renderPage();
    const today = listedDay("Wed 18 Nov 2026");

    expect(
      await within(today).findByRole("listitem", {
        name: "Vacuum, Routines, Planned",
      }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(square("Wed 18 Nov")).toHaveAttribute("aria-pressed", "true");
    expect(square("Wed 18 Nov")).toHaveAttribute("aria-current", "date");
    expect(square("Wed 18 Nov")).toHaveAttribute("data-compact", "true");
    expect(square("Tue 17 Nov")).toHaveAttribute("aria-pressed", "false");
    expect(screen.queryByRole("listitem", { name: /Professional/ })).toBeNull();
  });

  it("lists the day of the square that is touched, with its actions folded under More", async () => {
    fillTuesday();
    api.plans.plans = [vacuumPlan()];
    renderPage();
    await within(listedDay("Wed 18 Nov 2026")).findByRole("listitem", {
      name: "Vacuum, Routines, Planned",
    });

    expect(
      within(listedDay("Wed 18 Nov 2026"))
        .getAllByRole("button")
        .map(
          (button) => button.getAttribute("aria-label") ?? button.textContent,
        ),
    ).toEqual(["New event", "New routine", "Done", "More actions for Vacuum"]);

    fireEvent.click(square("Tue 17 Nov"));

    expect(square("Tue 17 Nov")).toHaveAttribute("aria-pressed", "true");
    expect(
      within(listedDay("Tue 17 Nov 2026"))
        .getAllByRole("listitem")
        .map((row) => row.getAttribute("aria-label")),
    ).toEqual(TUESDAY_IN_ORDER);
    expect(
      screen.queryByRole("region", { name: "Wed 18 Nov 2026" }),
    ).toBeNull();
  });

  it("draws one mark per entry in a square, hollow or filled by the state of a routine, and +N beyond four", async () => {
    fillTuesday();
    api.calendar.routines = [
      ...api.calendar.routines,
      planOccurrence({ planId: 12, title: "Clean", dueOn: TUESDAY }),
    ];
    renderPage();
    await waitFor(() => {
      expect(square("Tue 17 Nov")).toHaveAccessibleName("Tue 17 Nov, 6 items");
    });
    const marks = square("Tue 17 Nov").querySelector('[aria-hidden="true"]');

    expect(marks?.children).toHaveLength(4);
    expect(
      [...(marks?.querySelectorAll("[data-state]") ?? [])].map((mark) =>
        mark.getAttribute("data-state"),
      ),
    ).toEqual(["planned", "done"]);
    expect(square("Tue 17 Nov")).toHaveTextContent("17+2");
    expect(square("Mon 16 Nov")).toHaveTextContent(/^16$/);
  });

  it("keeps New event in the toolbar and offers New routine from the day only", () => {
    renderPage();

    expect(screen.getAllByRole("button", { name: "New event" })).toHaveLength(
      2,
    );
    expect(screen.getAllByRole("button", { name: "New routine" })).toHaveLength(
      1,
    );
    fireEvent.click(
      within(listedDay("Wed 18 Nov 2026")).getByRole("button", {
        name: "New routine",
      }),
    );

    expect(
      screen.getByRole("dialog", { name: "New routine" }),
    ).toBeInTheDocument();
  });

  it("stacks the days of the week, and opens a day in a panel", async () => {
    fillTuesday();
    renderPage("week");
    await findEntry("Vacuum, Routines, Done on Tue 17 Nov");

    expect(screen.getByTestId("week-columns").parentElement).toHaveAttribute(
      "data-compact",
      "true",
    );
    expect(entriesOf("Tue 17 Nov")).toEqual(TUESDAY_IN_ORDER);
    expect(
      screen.queryByRole("region", { name: "Wed 18 Nov 2026" }),
    ).toBeNull();

    openDay("Tue 17 Nov");

    expect(dayPanel("Tue 17 Nov 2026")).toBeInTheDocument();
  });
});
