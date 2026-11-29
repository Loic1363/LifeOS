import type {
  CalendarDateText,
  Occurrence,
  PlanOccurrence,
} from "@lifeos/contracts";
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
  setViewportWidth,
} from "../../../test/viewport";
import { createDataClient, DataProvider } from "../../data";
import { PLANS_TODAY, planOccurrence, vacuumPlan } from "../plans/plan-samples";
import { CalendarPage } from "./CalendarPage";
import { CalendarPanelProvider } from "./CalendarPanelProvider";
import type { CalendarView } from "./calendar-view";

const TODAY = "2026-11-14";
const SATURDAY_MORNING = new Date("2026-11-14T10:42:00Z");

const MEETING = {
  calendarId: 2,
  title: "Team meeting",
  allDay: false,
  startDate: "2026-11-09",
  startTime: "10:00",
  endDate: "2026-11-09",
  endTime: "11:00",
} as const;

let api: FakeApi;

function planItem(plan: PlanOccurrence): Occurrence {
  return automaticOccurrence("plans", plan.title, plan.shownOn, {
    key: `plan-${String(plan.planId)}@${plan.dueOn}`,
    allDay: plan.startTime === null,
    startTime: plan.startTime,
    endTime: plan.endTime,
    plan,
  });
}

function Harness({
  view: initialView,
  date: initialDate,
}: {
  view: CalendarView;
  date: CalendarDateText | null;
}): ReactElement {
  const [place, setPlace] = useState({ view: initialView, date: initialDate });
  return (
    <DataProvider client={createDataClient({ retries: 0 })}>
      <CalendarPanelProvider>
        <CalendarPage
          view={place.view}
          date={place.date}
          onNavigate={(view, date) => {
            setPlace({ view, date });
          }}
        />
      </CalendarPanelProvider>
    </DataProvider>
  );
}

function renderPage(
  view: CalendarView = "week",
  date: CalendarDateText | null = null,
): void {
  render(<Harness view={view} date={date} />);
}

function period(): HTMLElement {
  return screen.getByRole("group", { name: "Period" });
}

function findEvent(name: RegExp | string): Promise<HTMLElement> {
  return screen.findByRole("button", { name });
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
    expect(screen.getByRole("button", { name: "New" })).toBeEnabled();
  });
}

async function openNewEvent(trigger: string): Promise<HTMLElement> {
  await calendarsLoaded();
  fireEvent.click(screen.getByRole("button", { name: trigger }));
  return screen.getByRole("dialog", { name: "New event" });
}

async function openStoredEvent(): Promise<HTMLElement> {
  fireEvent.click(await findEvent(/^Team meeting/));
  return screen.findByRole("dialog", { name: "Edit event" });
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(SATURDAY_MORNING);
  api = new FakeApi(TODAY);
  api.install();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("the calendar toolbar", () => {
  it("shows the view, the period with its arrows and today, and the New button", () => {
    renderPage();

    expect(
      screen.getByRole("heading", { level: 1, name: "Calendar" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "View: Week" }),
    ).toBeInTheDocument();
    expect(period()).toHaveTextContent("9 – 15 Nov 2026");
    expect(
      within(period())
        .getAllByRole("button")
        .map((button) => button.getAttribute("aria-label")),
    ).toEqual(["Previous", "Next", "Go to today"]);
    expect(screen.getByRole("button", { name: "New" })).toHaveAttribute(
      "data-variant",
      "primary",
    );
  });

  it("moves to the previous and next period and back to today", () => {
    renderPage();

    fireEvent.click(within(period()).getByRole("button", { name: "Next" }));
    expect(period()).toHaveTextContent("16 – 22 Nov 2026");

    fireEvent.click(within(period()).getByRole("button", { name: "Previous" }));
    fireEvent.click(within(period()).getByRole("button", { name: "Previous" }));
    expect(period()).toHaveTextContent("2 – 8 Nov 2026");

    fireEvent.click(
      within(period()).getByRole("button", { name: "Go to today" }),
    );
    expect(period()).toHaveTextContent("9 – 15 Nov 2026");
  });

  it("switches between the four views", () => {
    renderPage();
    const choose = (current: string, next: string): void => {
      fireEvent.click(screen.getByRole("button", { name: `View: ${current}` }));
      fireEvent.click(screen.getByRole("option", { name: next }));
    };

    choose("Week", "Work week");
    expect(period()).toHaveTextContent("9 – 13 Nov 2026");
    expect(screen.queryByText("Sat 14")).not.toBeInTheDocument();
    expect(screen.getByText("Fri 13")).toBeInTheDocument();

    choose("Work week", "Day");
    expect(period()).toHaveTextContent("Sat 14 Nov 2026");
    expect(screen.getByText("Sat 14")).toBeInTheDocument();
    expect(screen.queryByText("Fri 13")).not.toBeInTheDocument();

    choose("Day", "Month");
    expect(period()).toHaveTextContent("November 2026");
    expect(screen.getByTestId("month-weeks")).toBeInTheDocument();
  });

  it("asks for the occurrences of the period shown", async () => {
    renderPage("workWeek", "2026-11-18");

    await waitFor(() => {
      expect(
        api.requestsTo("GET", "/api/calendar/occurrences").at(-1)?.query,
      ).toBe("from=2026-11-16&to=2026-11-20");
    });
  });
});

describe("the week view", () => {
  it("shows a column per day, today marked, with the current time", () => {
    renderPage();

    expect(screen.getByText("Mon 9")).toBeInTheDocument();
    expect(screen.getByText("Sun 15")).toBeInTheDocument();
    expect(screen.getByText("Sat 14")).toHaveAttribute("aria-current", "date");
    expect(screen.getByTestId("now-line").style.getPropertyValue("--now")).toBe(
      "11.7",
    );
    expect(screen.getByText("11:42")).toBeInTheDocument();
    expect(screen.getByText("08:00")).toBeInTheDocument();
  });

  it("shows events in the colour of their calendar, holidays as all-day bars, and runs with their figures", async () => {
    api.calendar.addEvent(MEETING);
    api.calendar.automaticOccurrences = [
      automaticOccurrence("belgianHolidays", "Armistice Day", "2026-11-11"),
      automaticOccurrence("runs", "Run", "2026-11-12", {
        allDay: false,
        startTime: "18:30",
        endTime: "20:00",
        run: { distanceM: 12000, durationSeconds: 5400, paceSecondsPerKm: 450 },
      }),
    ];
    renderPage();

    expect(
      await findEvent("Team meeting, 10:00–11:00, Professional"),
    ).toHaveAttribute("data-tone", "drinks");
    expect(
      within(screen.getByRole("group", { name: "All day" })).getByRole(
        "button",
        { name: "Armistice Day, all day, Belgian holidays" },
      ),
    ).toHaveAttribute("data-tone", "neutral");
    expect(await findEvent("Run, 18:30–20:00, Runs")).toHaveTextContent(
      "12 km · 7:30 /km",
    );
  });

  it("shows an outing on its time range and an outing without times as an all-day item, both under Outings", async () => {
    api.calendar.automaticOccurrences = [
      automaticOccurrence("outings", "Shopping at Rive Gauche", "2026-11-13", {
        allDay: false,
        startTime: "13:00",
        endTime: "16:00",
      }),
      automaticOccurrence("outings", "Coffee with Sarah", "2026-11-12"),
    ];
    renderPage();

    expect(
      await findEvent("Shopping at Rive Gauche, 13:00–16:00, Outings"),
    ).toHaveAttribute("data-tone", "social");
    expect(
      within(screen.getByRole("group", { name: "All day" })).getByRole(
        "button",
        { name: "Coffee with Sarah, all day, Outings" },
      ),
    ).toHaveAttribute("data-tone", "social");

    fireEvent.click(await findEvent(/^Shopping at Rive Gauche/));
    const card = screen.getByRole("dialog", {
      name: "Shopping at Rive Gauche",
    });
    expect(card).toHaveTextContent("Outings");
    expect(card).toHaveTextContent("Fri 13 Nov · 13:00–16:00");
    expect(screen.queryByRole("dialog", { name: "Edit event" })).toBeNull();
  });

  it("shows a plan in the colour of its category with the mark of its state, under Plans", async () => {
    api.calendar.automaticOccurrences = [
      planItem(
        planOccurrence({
          planId: 3,
          category: "gym",
          title: "Home routine",
          dueOn: "2026-11-13",
          startTime: "18:30",
          endTime: "19:30",
          state: "done",
          doneOn: "2026-11-13",
          actions: ["miss"],
        }),
      ),
      planItem(planOccurrence({ dueOn: "2026-11-12", state: "declined" })),
      planItem(
        planOccurrence({
          planId: 2,
          title: "Clean",
          dueOn: "2026-11-10",
          plannedOn: "2026-11-11",
          state: "postponed",
          postponedFrom: "2026-11-10",
        }),
      ),
      planItem(
        planOccurrence({
          planId: 4,
          title: "Change the sheets",
          dueOn: "2026-11-09",
          state: "missed",
        }),
      ),
      planItem(
        planOccurrence({
          planId: 5,
          category: "reading",
          title: "Weekly reading",
          dueOn: "2026-11-15",
          goal: {
            period: "week",
            unit: "pages",
            target: 100,
            amount: 40,
            percent: 40,
          },
        }),
      ),
    ];
    renderPage();

    const gym = await findEvent(
      "Home routine, 18:30–19:30, Plans, Done on Fri 13 Nov",
    );
    expect(gym).toHaveAttribute("data-tone", "gym");
    expect(gym).toHaveAttribute("data-mark", "done");
    expect(
      within(gym).getByRole("img", { name: "Done on Fri 13 Nov" }),
    ).toBeInTheDocument();
    const allDay = within(screen.getByRole("group", { name: "All day" }));
    const declined = allDay.getByRole("button", {
      name: "Vacuum, all day, Plans, Declined",
    });
    expect(declined).toHaveAttribute("data-mark", "declined");
    expect(declined).toHaveAttribute("data-tone", "home");
    expect(
      allDay.getByRole("button", {
        name: "Clean, all day, Plans, Postponed from Tue 10 Nov",
      }),
    ).toHaveAttribute("data-mark", "postponed");
    expect(
      allDay.getByRole("button", {
        name: "Change the sheets, all day, Plans, Missed",
      }),
    ).toHaveAttribute("data-mark", "missed");
    const goal = allDay.getByRole("button", {
      name: "Weekly reading · 40 %, all day, Plans",
    });
    expect(goal).toHaveAttribute("data-tone", "learning");
    expect(goal).not.toHaveAttribute("data-mark");
  });

  it("folds the all-day plans of a busy day into one line, which opens the day with each plan", async () => {
    api.calendar.automaticOccurrences = [
      automaticOccurrence("belgianHolidays", "Armistice Day", "2026-11-11"),
      ...["Conference", "Fair", "Visit"].map((title) =>
        automaticOccurrence("outings", title, "2026-11-11"),
      ),
      planItem(planOccurrence({ dueOn: "2026-11-11", state: "declined" })),
      planItem(
        planOccurrence({
          planId: 2,
          title: "Clean",
          dueOn: "2026-11-11",
          state: "missed",
        }),
      ),
      planItem(
        planOccurrence({ planId: 3, title: "Long run", dueOn: "2026-11-11" }),
      ),
    ];
    renderPage();

    const line = await findEvent(
      "3 plans on Wed 11 Nov: Clean, Missed; Long run, Planned; Vacuum, Declined",
    );
    expect(line).toHaveTextContent("Plans · 3");
    expect(
      [...line.querySelectorAll("[data-state]")].map((mark) =>
        mark.getAttribute("data-state"),
      ),
    ).toEqual(["missed", "planned", "declined"]);
    expect(
      screen.getByRole("button", { name: "+ 2 more" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /^Vacuum, all day/ }),
    ).toBeNull();

    fireEvent.click(line);

    expect(
      await findEvent("Vacuum, all day, Plans, Declined"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Clean, all day, Plans, Missed" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Long run, all day, Plans" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "View: Day" }),
    ).toBeInTheDocument();
  });

  it("marks a plan as done, declines it or postpones it from its details", async () => {
    api.plans.plans = [vacuumPlan()];
    api.calendar.automaticOccurrences = [
      planItem(vacuumPlan().next ?? planOccurrence()),
    ];
    renderPage("week", PLANS_TODAY);

    fireEvent.click(await findEvent(/^Vacuum/));
    const card = screen.getByRole("dialog", { name: "Vacuum" });
    expect(card).toHaveTextContent("Plans");
    expect(card).toHaveTextContent("Planned");
    expect(card).toHaveTextContent("By Fri 20 Nov at the latest");
    expect(
      within(card).getByRole("button", { name: "Decline Vacuum" }),
    ).toBeInTheDocument();
    expect(
      within(card).getByRole("button", { name: "Postpone Vacuum" }),
    ).toBeInTheDocument();
    fireEvent.click(within(card).getByRole("button", { name: "Done" }));

    await waitFor(() => {
      expect(screen.queryByRole("dialog", { name: "Vacuum" })).toBeNull();
    });
    expect(api.plans.requestsOf("PUT")).toEqual([
      {
        method: "PUT",
        path: `/plans/1/occurrences/${PLANS_TODAY}`,
        body: { action: "done", doneOn: "2026-11-14" },
      },
    ]);
    expect(screen.queryByRole("dialog", { name: "Edit event" })).toBeNull();
  });

  it("offers to undo a plan that was settled by hand, with its state in the details", async () => {
    const declined = planOccurrence({
      dueOn: "2026-11-12",
      state: "declined",
      resolvedBy: "manual",
      actions: ["reset"],
    });
    api.plans.plans = [vacuumPlan({ next: declined })];
    api.calendar.automaticOccurrences = [planItem(declined)];
    renderPage();

    fireEvent.click(await findEvent(/^Vacuum/));
    const card = screen.getByRole("dialog", { name: "Vacuum" });
    expect(within(card).queryByRole("button", { name: "Done" })).toBeNull();
    fireEvent.click(
      within(card).getByRole("button", { name: "Undo for Vacuum" }),
    );

    await waitFor(() => {
      expect(
        api.plans.requestsOf("PUT").map((request) => request.body),
      ).toEqual([{ action: "reset" }]);
    });
  });

  it("shows a workout at its start time and a workout without one as an all-day item, both under Workouts", async () => {
    api.calendar.automaticOccurrences = [
      automaticOccurrence("workouts", "Home routine", "2026-11-13", {
        allDay: false,
        startTime: "18:30",
        endTime: "18:51",
      }),
      automaticOccurrence("workouts", "Workout", "2026-11-12"),
    ];
    renderPage();

    expect(
      await findEvent("Home routine, 18:30–18:51, Workouts"),
    ).toHaveAttribute("data-tone", "gym");
    expect(
      within(screen.getByRole("group", { name: "All day" })).getByRole(
        "button",
        { name: "Workout, all day, Workouts" },
      ),
    ).toHaveAttribute("data-tone", "gym");

    fireEvent.click(await findEvent(/^Home routine/));
    const card = screen.getByRole("dialog", { name: "Home routine" });
    expect(card).toHaveTextContent("Workouts");
    expect(card).toHaveTextContent("Fri 13 Nov · 18:30–18:51");
    expect(screen.queryByRole("dialog", { name: "Edit event" })).toBeNull();
  });

  it("shades the column of a Belgian holiday, with its event still in it", async () => {
    api.calendar.addEvent({
      ...MEETING,
      startDate: "2026-11-11",
      endDate: "2026-11-11",
    });
    api.calendar.automaticOccurrences = [
      automaticOccurrence("belgianHolidays", "Armistice Day", "2026-11-11"),
    ];
    renderPage();

    const meeting = await findEvent("Team meeting, 10:00–11:00, Professional");
    const armistice = screen.getByRole("group", { name: "Wed 11 Nov" });
    expect(armistice).toHaveAttribute("data-holiday", "true");
    expect(armistice).toContainElement(meeting);
    expect(
      screen
        .getAllByRole("group")
        .filter((group) => group.getAttribute("data-holiday") === "true"),
    ).toEqual([armistice]);
    expect(
      within(screen.getByRole("group", { name: "All day" })).getByRole(
        "button",
        { name: "Armistice Day, all day, Belgian holidays" },
      ),
    ).toBeInTheDocument();
  });

  it("shades no column when no visible calendar includes the Belgian holidays", async () => {
    api.calendar.addEvent({
      ...MEETING,
      startDate: "2026-11-11",
      endDate: "2026-11-11",
    });
    api.calendar.automaticOccurrences = [];
    renderPage();

    await findEvent("Team meeting, 10:00–11:00, Professional");
    expect(screen.getByRole("group", { name: "Wed 11 Nov" })).toHaveAttribute(
      "data-holiday",
      "false",
    );
    expect(document.querySelector('[data-holiday="true"]')).toBeNull();
  });

  it("places overlapping events side by side", async () => {
    api.calendar.addEvent({
      ...MEETING,
      title: "Site visit",
      endTime: "12:00",
    });
    api.calendar.addEvent({
      ...MEETING,
      title: "Supplier call",
      startTime: "10:30",
    });
    renderPage();

    const visit = await findEvent(/^Site visit/);
    const call = await findEvent(/^Supplier call/);

    expect(visit.style.getPropertyValue("--event-lanes")).toBe("2");
    expect(call.style.getPropertyValue("--event-lane")).toBe("1");
  });

  it("hatches the free hours and not the busy ones", async () => {
    api.calendar.addEvent(MEETING);
    renderPage();
    await findEvent(/^Team meeting/);

    expect(
      screen.getByRole("button", { name: "New event on Mon 9 Nov at 10:00" }),
    ).toHaveAttribute("data-free", "false");
    expect(
      screen.getByRole("button", { name: "New event on Mon 9 Nov at 09:00" }),
    ).toHaveAttribute("data-free", "true");
  });

  it("opens a small detail card for a read-only event, not the panel", async () => {
    api.calendar.automaticOccurrences = [
      automaticOccurrence("belgianHolidays", "Armistice Day", "2026-11-11"),
    ];
    renderPage();

    fireEvent.click(await findEvent(/^Armistice Day/));
    const card = screen.getByRole("dialog", { name: "Armistice Day" });

    expect(card).toHaveTextContent("Belgian holidays");
    expect(card).toHaveTextContent("Wed 11 Nov 2026");
    expect(card).toHaveTextContent("Public holiday in Belgium");
    expect(screen.queryByRole("dialog", { name: "Edit event" })).toBeNull();

    fireEvent.keyDown(document, { key: "Escape" });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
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

    expect(await findEvent(/^Team meeting/)).toBeInTheDocument();
    await waitFor(() => {
      expect(
        screen.queryByText("Couldn't load the calendar"),
      ).not.toBeInTheDocument();
    });
  });
});

describe("creating an event", () => {
  it("opens the panel at the clicked hour, in the default calendar, focused on the title", async () => {
    renderPage();
    const panel = await openNewEvent("New event on Tue 10 Nov at 14:00");

    expect(within(panel).getByLabelText("Title")).toHaveFocus();
    expect(within(panel).getByLabelText("Start date")).toHaveValue(
      "2026-11-10",
    );
    expect(within(panel).getByLabelText("Start time")).toHaveValue("14:00");
    expect(within(panel).getByLabelText("End time")).toHaveValue("15:00");
    expect(
      within(panel).getByRole("radio", { name: "My calendar" }),
    ).toBeChecked();
    expect(within(panel).getByRole("radio", { name: "Timed" })).toBeChecked();
    expect(within(panel).getByRole("radio", { name: "Never" })).toBeChecked();
    expect(
      within(panel).queryByRole("button", { name: "Delete" }),
    ).not.toBeInTheDocument();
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
    const panel = await openNewEvent("New event on Tue 10 Nov at 14:00");

    expect(within(panel).getByRole("radio", { name: "Home" })).toBeChecked();

    type(panel, "Title", "Dentist");
    fireEvent.click(within(panel).getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(
        api.requestsTo("POST", "/api/calendar/events")[0]?.body,
      ).toMatchObject({ calendarId: 1, title: "Dentist" });
    });
  });

  it("saves the event and shows it in the grid", async () => {
    renderPage();
    const panel = await openNewEvent("New event on Tue 10 Nov at 14:00");

    type(panel, "Title", "Dentist");
    fireEvent.click(within(panel).getByRole("radio", { name: "Professional" }));
    type(panel, "Event notes", "Bring the insurance card");
    fireEvent.click(within(panel).getByRole("button", { name: "Save" }));

    expect(
      await findEvent("Dentist, 14:00–15:00, Professional"),
    ).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(api.requestsTo("POST", "/api/calendar/events")[0]?.body).toEqual({
      calendarId: 2,
      title: "Dentist",
      notes: "Bring the insurance card",
      allDay: false,
      startDate: "2026-11-10",
      startTime: "14:00",
      endDate: "2026-11-10",
      endTime: "15:00",
      recurrence: null,
    });
  });

  it("starts an all-day event from the all-day row", async () => {
    renderPage();
    const panel = await openNewEvent("New all-day event on Wed 11 Nov");

    expect(within(panel).getByRole("radio", { name: "All day" })).toBeChecked();
    expect(within(panel).queryByLabelText("Start time")).toBeNull();
    expect(within(panel).getByLabelText("End date")).toHaveValue("2026-11-11");
  });

  it("starts at the next full hour of today from the New button", async () => {
    renderPage();
    const panel = await openNewEvent("New");

    expect(within(panel).getByLabelText("Start date")).toHaveValue(TODAY);
    expect(within(panel).getByLabelText("Start time")).toHaveValue("12:00");
  });

  it("starts at 09:00 on the first day shown when today is not shown", async () => {
    renderPage("week", "2026-11-25");
    const panel = await openNewEvent("New");

    expect(within(panel).getByLabelText("Start date")).toHaveValue(
      "2026-11-23",
    );
    expect(within(panel).getByLabelText("Start time")).toHaveValue("09:00");
  });

  it("asks to add a calendar first when there is none", async () => {
    api.calendar.calendars = [];
    renderPage();
    await calendarsLoaded();

    fireEvent.click(screen.getByRole("button", { name: "New" }));

    expect(
      screen.getByRole("dialog", { name: "New calendar" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("dialog", { name: "New event" })).toBeNull();
  });

  it("shows the field errors on Save and does not send an incomplete event", async () => {
    renderPage();
    const panel = await openNewEvent("New");

    typeTime(panel, "End time", "11:00");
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
    const panel = await openNewEvent("New event on Tue 10 Nov at 14:00");

    for (const label of ["Start time", "End time"]) {
      const field = within(panel).getByLabelText(label);
      expect(field).toHaveAttribute("inputmode", "numeric");
      expect(field).toHaveAttribute("placeholder", "HH:MM");
      expect(field).not.toHaveAttribute("type", "time");
    }

    typeTime(panel, "Start time", "1830");

    expect(within(panel).getByLabelText("Start time")).toHaveValue("18:30");
    expect(within(panel).getByLabelText("End time")).toHaveValue("19:30");
    expect(panel).toHaveTextContent("Tue 10 Nov · 18:30–19:30");
  });

  it("refuses a time that does not exist, says why, and keeps the last valid one", async () => {
    renderPage();
    const panel = await openNewEvent("New event on Tue 10 Nov at 14:00");

    typeTime(panel, "End time", "25:99");

    expect(within(panel).getByRole("alert")).toHaveTextContent(
      "Use HH:MM, from 00:00 to 23:59",
    );
    expect(within(panel).getByLabelText("End time")).toHaveValue("15:00");

    type(panel, "Title", "Dentist");
    fireEvent.click(within(panel).getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(
        api.requestsTo("POST", "/api/calendar/events")[0]?.body,
      ).toMatchObject({ startTime: "14:00", endTime: "15:00" });
    });
  });

  it("saves the time just typed with Ctrl+Enter from the time field", async () => {
    renderPage();
    const panel = await openNewEvent("New event on Tue 10 Nov at 14:00");
    type(panel, "Title", "Dentist");
    const end = within(panel).getByLabelText("End time");

    fireEvent.change(end, { target: { value: "16:45" } });
    fireEvent.keyDown(end, { key: "Enter", ctrlKey: true });

    await waitFor(() => {
      expect(
        api.requestsTo("POST", "/api/calendar/events")[0]?.body,
      ).toMatchObject({ startTime: "14:00", endTime: "16:45" });
    });
  });

  it("does not save with Ctrl+Enter while the typed time is refused", async () => {
    renderPage();
    const panel = await openNewEvent("New event on Tue 10 Nov at 14:00");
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
    const panel = await openNewEvent("New");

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

    fireEvent.click(screen.getByRole("button", { name: "New" }));
    const second = screen.getByRole("dialog", { name: "New event" });
    type(second, "Title", "Coffee");
    fireEvent.keyDown(within(second).getByLabelText("Title"), { key: "Enter" });

    await waitFor(() => {
      expect(api.requestsTo("POST", "/api/calendar/events")).toHaveLength(2);
    });
  });

  it("asks before discarding changes, and closes at once without any", async () => {
    renderPage();
    const panel = await openNewEvent("New");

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

    fireEvent.click(screen.getByRole("button", { name: "New" }));
    fireEvent.keyDown(document, { key: "Escape" });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("shows what the API refuses under its field", async () => {
    renderPage();
    const panel = await openNewEvent("New");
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
    const panel = await openNewEvent("New");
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

    expect(
      await findEvent("Team meeting, 09:30–10:30, Professional"),
    ).toBeInTheDocument();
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
    expect(panel).toHaveTextContent("Mon 9 Nov · All day");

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
        screen.queryByRole("button", { name: /^Team meeting/ }),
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

describe("the month view", () => {
  it("shows events as lines, holidays as bars of one day, and opens a day from its number", async () => {
    api.calendar.addEvent(MEETING);
    api.calendar.automaticOccurrences = [
      automaticOccurrence("belgianHolidays", "Armistice Day", "2026-11-11"),
    ];
    renderPage("month");

    expect(
      await findEvent("Team meeting, 10:00, Professional"),
    ).toHaveTextContent("10:00Team meeting");
    const holiday = await findEvent("Armistice Day, all day, Belgian holidays");
    expect(holiday).toHaveAttribute("data-tone", "neutral");
    expect(holiday.parentElement?.style.getPropertyValue("--bar-span")).toBe(
      "1",
    );

    fireEvent.click(screen.getByRole("button", { name: "Open Wed 11 Nov" }));

    expect(period()).toHaveTextContent("Wed 11 Nov 2026");
    expect(
      screen.getByRole("button", { name: "View: Day" }),
    ).toBeInTheDocument();
  });

  it("tints the cell of a Belgian holiday, and none without the holiday", async () => {
    api.calendar.automaticOccurrences = [
      automaticOccurrence("belgianHolidays", "Armistice Day", "2026-11-11"),
    ];
    renderPage("month");

    await findEvent("Armistice Day, all day, Belgian holidays");
    const tinted = [...document.querySelectorAll('[data-holiday="true"]')];
    expect(tinted).toHaveLength(1);
    expect(tinted[0]).toContainElement(
      screen.getByRole("button", { name: "Open Wed 11 Nov" }),
    );
  });

  it("draws a trip of several days as one bar per week row, and opens it from either", async () => {
    api.calendar.addEvent({
      calendarId: 1,
      title: "Road trip",
      allDay: true,
      startDate: "2026-11-13",
      endDate: "2026-11-17",
    });
    renderPage("month");

    const pieces = await screen.findAllByRole("button", {
      name: "Road trip, all day, My calendar",
    });

    expect(
      pieces.map((piece) => [
        piece.parentElement?.style.getPropertyValue("--bar-column"),
        piece.parentElement?.style.getPropertyValue("--bar-span"),
        piece.getAttribute("data-continues-before"),
        piece.getAttribute("data-continues-after"),
      ]),
    ).toEqual([
      ["5", "3", "false", "true"],
      ["1", "2", "true", "false"],
    ]);

    fireEvent.click(pieces[1] ?? document.body);

    expect(
      await screen.findByRole("dialog", { name: "Edit event" }),
    ).toBeInTheDocument();
  });

  it("opens the day from the count of what does not fit", async () => {
    for (const title of ["A", "B", "C", "D", "E"]) {
      api.calendar.addEvent({ ...MEETING, title });
    }
    renderPage("month");

    fireEvent.click(await findEvent("3 more on Mon 9 Nov"));

    expect(period()).toHaveTextContent("Mon 9 Nov 2026");
  });

  it("creates an all-day event from the empty part of a day", async () => {
    renderPage("month");
    const panel = await openNewEvent("New event on Fri 20 Nov");

    expect(within(panel).getByRole("radio", { name: "All day" })).toBeChecked();
    expect(within(panel).getByLabelText("Start date")).toHaveValue(
      "2026-11-20",
    );
  });

  it("moves by a month", () => {
    renderPage("month");

    fireEvent.click(within(period()).getByRole("button", { name: "Next" }));

    expect(period()).toHaveTextContent("December 2026");
  });

  it("folds the plans of a day into one line, which opens the day with each plan", async () => {
    api.calendar.automaticOccurrences = [
      planItem(planOccurrence({ dueOn: "2026-11-11", state: "declined" })),
      planItem(
        planOccurrence({
          planId: 2,
          title: "Clean",
          dueOn: "2026-11-11",
          state: "missed",
        }),
      ),
      planItem(
        planOccurrence({ planId: 3, title: "Long run", dueOn: "2026-11-12" }),
      ),
    ];
    renderPage("month");

    const line = await findEvent(
      "2 plans on Wed 11 Nov: Clean, Missed; Vacuum, Declined",
    );
    expect(line).toHaveTextContent("Plans · 2");
    expect(
      [...line.querySelectorAll("[data-state]")].map((mark) =>
        mark.getAttribute("data-state"),
      ),
    ).toEqual(["missed", "declined"]);
    expect(
      screen.queryByRole("button", { name: /^Vacuum, all day/ }),
    ).toBeNull();
    expect(
      screen.getByRole("button", { name: "Long run, all day, Plans" }),
    ).toBeInTheDocument();

    fireEvent.click(line);

    expect(period()).toHaveTextContent("Wed 11 Nov 2026");
    expect(
      await findEvent("Vacuum, all day, Plans, Declined"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Clean, all day, Plans, Missed" }),
    ).toBeInTheDocument();
  });
});

describe("on a narrow screen", () => {
  beforeEach(() => {
    setViewportWidth(NARROW_VIEWPORT_WIDTH);
  });

  it("offers the day and the month only", () => {
    renderPage("day");

    fireEvent.click(screen.getByRole("button", { name: "View: Day" }));

    expect(
      screen.getAllByRole("option").map((option) => option.textContent),
    ).toEqual(["Day", "Month"]);
  });

  it("shows the month as squares that open the day", async () => {
    api.calendar.addEvent({
      ...MEETING,
      startDate: "2026-11-16",
      endDate: "2026-11-16",
    });
    renderPage("month");

    fireEvent.click(await findEvent("Mon 16 Nov, 1 event"));

    expect(period()).toHaveTextContent("Mon 16 Nov 2026");
    expect(await findEvent(/^Team meeting, 10:00–11:00/)).toBeInTheDocument();
  });

  it("keeps one dot per plan in the month", async () => {
    api.calendar.automaticOccurrences = [
      planItem(planOccurrence({ dueOn: "2026-11-11" })),
      planItem(
        planOccurrence({ planId: 2, title: "Clean", dueOn: "2026-11-11" }),
      ),
      planItem(
        planOccurrence({ planId: 3, title: "Laundry", dueOn: "2026-11-11" }),
      ),
    ];
    renderPage("month");

    expect(await findEvent("Wed 11 Nov, 3 events")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /plans on/ })).toBeNull();
  });
});
