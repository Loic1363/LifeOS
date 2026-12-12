import type { Calendar } from "@lifeos/contracts";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FakeApi } from "../../../test/fake-api";
import { createDataClient, DataProvider } from "../../data";
import { automaticSources } from "../../../test/fake-calendar-api";
import {
  calendarFormErrors,
  canDelete,
  deletionQuestion,
  formOfCalendar,
  isCalendarName,
  sourcesSummary,
  toCalendarFormErrors,
  toCalendarInput,
} from "./calendar-form";
import {
  CalendarPanelProvider,
  useCalendarPanel,
} from "./CalendarPanelProvider";
import { CalendarSidebarSection } from "./CalendarSidebarSection";

const TODAY = "2026-11-14";

const EVERY_SOURCE = {
  belgianHolidays: true,
  runs: true,
  outings: true,
  workouts: true,
};
const NO_SOURCE = {
  belgianHolidays: false,
  runs: false,
  outings: false,
  workouts: false,
};

const WORK: Calendar = {
  id: 2,
  name: "Professional",
  color: "drinks",
  visible: true,
  isDefault: false,
  sources: { ...EVERY_SOURCE, runs: false },
  eventCount: 12,
};

describe("the calendar form", () => {
  it("starts empty, violet and with every source for a new calendar, or from the calendar", () => {
    expect(formOfCalendar(null)).toEqual({
      name: "",
      color: "sleep",
      sources: EVERY_SOURCE,
    });
    expect(formOfCalendar(WORK)).toEqual({
      name: "Professional",
      color: "drinks",
      sources: { ...EVERY_SOURCE, runs: false },
    });
  });

  it("needs a name, of 40 characters at most", () => {
    expect(
      calendarFormErrors({ name: "  ", color: "sleep", sources: EVERY_SOURCE }),
    ).toEqual({ name: "Give the calendar a name" });
    expect(
      calendarFormErrors({
        name: "Family",
        color: "sleep",
        sources: EVERY_SOURCE,
      }),
    ).toEqual({});
    expect(isCalendarName("x".repeat(40))).toBe(true);
    expect(isCalendarName("x".repeat(41))).toBe(false);
  });

  it("trims the name, sends the switches and keeps the visibility of an edited calendar", () => {
    expect(
      toCalendarInput(
        { name: " Family ", color: "heart", sources: EVERY_SOURCE },
        null,
      ),
    ).toEqual({
      name: "Family",
      color: "heart",
      visible: true,
      sources: EVERY_SOURCE,
    });
    expect(
      toCalendarInput(
        { name: "Work", color: "body", sources: NO_SOURCE },
        { ...WORK, visible: false },
      ),
    ).toEqual({
      name: "Work",
      color: "body",
      visible: false,
      sources: NO_SOURCE,
    });
  });

  it("sums up what a calendar shows", () => {
    const known = automaticSources();

    expect(sourcesSummary(EVERY_SOURCE, known)).toBe("Everything");
    expect(sourcesSummary(NO_SOURCE, known)).toBe("Nothing automatic");
    expect(sourcesSummary({ ...EVERY_SOURCE, runs: false }, known)).toBe(
      "Belgian holidays, Outings, Workouts",
    );
    expect(Object.keys(formOfCalendar(null).sources)).toEqual([
      "belgianHolidays",
      "runs",
      "outings",
      "workouts",
    ]);
  });

  it("lets every calendar be deleted except the default one and a new one", () => {
    expect(canDelete(WORK)).toBe(true);
    expect(canDelete({ ...WORK, isDefault: true })).toBe(false);
    expect(canDelete(null)).toBe(false);
  });

  it("puts the issue of the API under the name, the others on the form", () => {
    expect(
      toCalendarFormErrors([
        { path: "name", message: "must be between 1 and 40 characters" },
        { path: "color", message: "must be one of the calendar colors" },
      ]),
    ).toEqual({
      name: "must be between 1 and 40 characters",
      form: "must be one of the calendar colors",
    });
  });

  it("asks before deleting, naming the events that go with the calendar", () => {
    expect(deletionQuestion(WORK)).toBe(
      'Delete "Professional" and its 12 events?',
    );
    expect(deletionQuestion({ ...WORK, eventCount: 1 })).toBe(
      'Delete "Professional" and its event?',
    );
    expect(deletionQuestion({ ...WORK, eventCount: 0 })).toBe(
      'Delete "Professional"?',
    );
  });
});

describe("the calendars of the sidebar", () => {
  let api: FakeApi;
  const onFollow = vi.fn((event: { preventDefault: () => void }) => {
    event.preventDefault();
  });

  function renderSection(): void {
    render(
      <DataProvider client={createDataClient({ retries: 0 })}>
        <CalendarPanelProvider>
          <ul>
            <CalendarSidebarSection href="/calendar" onFollow={onFollow} />
          </ul>
        </CalendarPanelProvider>
      </DataProvider>,
    );
  }

  async function section(): Promise<HTMLElement> {
    const region = screen.getByRole("region", { name: "Calendars" });
    await within(region).findByRole("link", { name: "My calendar" });
    return region;
  }

  beforeEach(() => {
    api = new FakeApi(TODAY);
    api.install();
    onFollow.mockClear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("lists only the user calendars, each with its square and its pen, and a plus beside the heading", async () => {
    renderSection();
    const region = await section();

    expect(
      within(region)
        .getAllByRole("link")
        .map((link) => [link.textContent, link.getAttribute("href")]),
    ).toEqual([
      ["My calendar", "/calendar"],
      ["Professional", "/calendar"],
    ]);
    expect(
      within(region)
        .getAllByRole("switch")
        .map((square) => square.getAttribute("aria-label")),
    ).toEqual(["Show My calendar", "Show Professional"]);
    expect(
      within(region)
        .getAllByRole("button", { name: /^Edit / })
        .map((button) => button.getAttribute("aria-label")),
    ).toEqual(["Edit My calendar", "Edit Professional"]);
    expect(
      within(region).getByRole("button", { name: "Add calendar" }),
    ).toBeInTheDocument();
    expect(within(region).getAllByRole("listitem")).toHaveLength(2);
  });

  it("lists no automatic source", async () => {
    renderSection();
    const region = await section();

    for (const name of [
      "Belgian holidays",
      "Runs",
      "Outings",
      "Workouts",
      "Routines",
    ]) {
      expect(within(region).queryByText(name)).not.toBeInTheDocument();
    }
  });

  it("follows a row to the calendar page", async () => {
    renderSection();
    const region = await section();

    fireEvent.click(within(region).getByRole("link", { name: "Professional" }));

    expect(onFollow).toHaveBeenCalledOnce();
  });

  it("hides a calendar from its square, at once", async () => {
    renderSection();
    const region = await section();
    api.holdAnswers();

    fireEvent.click(
      within(region).getByRole("switch", { name: "Show Professional" }),
    );

    await waitFor(() => {
      expect(
        within(region).getByRole("switch", { name: "Show Professional" }),
      ).not.toBeChecked();
    });
    expect(api.calendar.calendars[1]?.visible).toBe(true);
    api.releaseAnswers();
    await waitFor(() => {
      expect(api.calendar.calendars[1]?.visible).toBe(false);
    });
  });

  it("adds a calendar from the panel", async () => {
    renderSection();
    const region = await section();

    fireEvent.click(
      within(region).getByRole("button", { name: "Add calendar" }),
    );
    const panel = screen.getByRole("dialog", { name: "New calendar" });

    expect(within(panel).getByLabelText("Calendar name")).toHaveFocus();
    expect(within(panel).getByRole("radio", { name: "Violet" })).toBeChecked();
    expect(
      within(panel).queryByRole("button", { name: "Delete calendar" }),
    ).not.toBeInTheDocument();
    expect(
      within(panel)
        .getAllByRole("switch")
        .map((source) => [source.textContent, source.ariaChecked]),
    ).toEqual([
      ["Belgian holidays", "true"],
      ["Runs", "true"],
      ["Outings", "true"],
      ["Workouts", "true"],
    ]);

    fireEvent.change(within(panel).getByLabelText("Calendar name"), {
      target: { value: "Family" },
    });
    fireEvent.click(within(panel).getByRole("radio", { name: "Purple" }));
    fireEvent.click(within(panel).getByRole("button", { name: "Save" }));

    expect(
      await within(region).findByRole("link", { name: "Family" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(api.requestsTo("POST", "/api/calendar/calendars")[0]?.body).toEqual({
      name: "Family",
      color: "heart",
      visible: true,
      sources: EVERY_SOURCE,
    });
  });

  it("switches each source of a calendar off, and on again", async () => {
    renderSection();
    const region = await section();
    fireEvent.click(
      within(region).getByRole("button", { name: "Edit Professional" }),
    );
    const panel = screen.getByRole("dialog", { name: "Edit calendar" });
    const shows = within(panel).getByRole("region", { name: "Shows" });

    expect(within(shows).getByText("Everything")).toBeInTheDocument();

    for (const name of ["Belgian holidays", "Runs", "Outings", "Workouts"]) {
      fireEvent.click(within(shows).getByRole("switch", { name }));
      expect(within(shows).getByRole("switch", { name })).not.toBeChecked();
    }
    expect(within(shows).getByText("Nothing automatic")).toBeInTheDocument();
    expect(api.requestsTo("PUT")).toHaveLength(0);

    fireEvent.click(within(shows).getByRole("switch", { name: "Runs" }));
    expect(within(shows).getAllByText("Runs")).toHaveLength(2);
    fireEvent.click(within(panel).getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(api.calendar.calendars[1]?.sources).toEqual({
        belgianHolidays: false,
        runs: true,
        outings: false,
        workouts: false,
      });
    });
    expect(api.calendar.calendars[0]?.sources).toEqual(EVERY_SOURCE);
  });

  it("opens a calendar with its stored switches", async () => {
    api.calendar.calendars = api.calendar.calendars.map((calendar) =>
      calendar.isDefault
        ? { ...calendar, sources: { ...EVERY_SOURCE, outings: false } }
        : calendar,
    );
    renderSection();
    const region = await section();

    fireEvent.click(
      within(region).getByRole("button", { name: "Edit My calendar" }),
    );
    const panel = screen.getByRole("dialog", { name: "Edit calendar" });

    expect(
      within(panel).getByRole("switch", { name: "Outings" }),
    ).not.toBeChecked();
    expect(within(panel).getByRole("switch", { name: "Runs" })).toBeChecked();
  });

  it("renames and recolours the default calendar, which has no delete action", async () => {
    renderSection();
    const region = await section();
    fireEvent.click(
      within(region).getByRole("button", { name: "Edit My calendar" }),
    );
    const panel = screen.getByRole("dialog", { name: "Edit calendar" });

    expect(
      within(panel).queryByRole("button", { name: /Delete/ }),
    ).not.toBeInTheDocument();

    fireEvent.change(within(panel).getByLabelText("Calendar name"), {
      target: { value: "Home" },
    });
    fireEvent.click(within(panel).getByRole("radio", { name: "Green" }));
    fireEvent.click(within(panel).getByRole("button", { name: "Save" }));

    expect(
      await within(region).findByRole("link", { name: "Home" }),
    ).toBeInTheDocument();
    expect(api.calendar.calendars[0]).toMatchObject({
      name: "Home",
      color: "activity",
      isDefault: true,
    });
  });

  it("asks for a name before saving, and saves with Enter", async () => {
    renderSection();
    const region = await section();
    fireEvent.click(
      within(region).getByRole("button", { name: "Add calendar" }),
    );
    const panel = screen.getByRole("dialog", { name: "New calendar" });
    const name = within(panel).getByLabelText("Calendar name");

    fireEvent.keyDown(name, { key: "Enter" });

    expect(within(panel).getByRole("alert")).toHaveTextContent(
      "Give the calendar a name",
    );
    expect(api.requestsTo("POST")).toHaveLength(0);

    fireEvent.change(name, { target: { value: "Club" } });
    fireEvent.keyDown(name, { key: "Enter" });

    expect(
      await within(region).findByRole("link", { name: "Club" }),
    ).toBeInTheDocument();
  });

  it("renames and recolours a calendar from its pen", async () => {
    renderSection();
    const region = await section();

    fireEvent.click(
      within(region).getByRole("button", { name: "Edit Professional" }),
    );
    const panel = screen.getByRole("dialog", { name: "Edit calendar" });

    expect(within(panel).getByLabelText("Calendar name")).toHaveValue(
      "Professional",
    );
    expect(within(panel).getByRole("radio", { name: "Blue" })).toBeChecked();

    fireEvent.change(within(panel).getByLabelText("Calendar name"), {
      target: { value: "Work" },
    });
    fireEvent.click(within(panel).getByRole("radio", { name: "Orange" }));
    fireEvent.click(within(panel).getByRole("button", { name: "Save" }));

    expect(
      await within(region).findByRole("link", { name: "Work" }),
    ).toBeInTheDocument();
    expect(api.calendar.calendars[1]).toMatchObject({
      name: "Work",
      color: "body",
      visible: true,
    });
  });

  it("deletes a calendar and its events only after a confirmation inside the page", async () => {
    const confirmed = vi.spyOn(window, "confirm");
    for (const title of ["Team meeting", "Review", "Workshop", "Site visit"]) {
      api.calendar.addEvent({
        calendarId: 2,
        title,
        allDay: true,
        startDate: TODAY,
        endDate: TODAY,
      });
    }
    api.calendar.addEvent({
      calendarId: 1,
      title: "Dentist",
      allDay: true,
      startDate: TODAY,
      endDate: TODAY,
    });
    renderSection();
    const region = await section();
    fireEvent.click(
      within(region).getByRole("button", { name: "Edit Professional" }),
    );
    const panel = screen.getByRole("dialog", { name: "Edit calendar" });

    fireEvent.click(
      within(panel).getByRole("button", { name: "Delete calendar" }),
    );

    expect(within(panel).getByRole("alert")).toHaveTextContent(
      'Delete "Professional" and its 4 events?',
    );
    expect(api.requestsTo("DELETE")).toHaveLength(0);

    fireEvent.click(within(panel).getByRole("button", { name: "Cancel" }));
    expect(within(panel).queryByRole("alert")).not.toBeInTheDocument();
    expect(
      within(panel).getByRole("button", { name: "Save" }),
    ).toBeInTheDocument();
    expect(api.calendar.calendars).toHaveLength(2);

    fireEvent.click(
      within(panel).getByRole("button", { name: "Delete calendar" }),
    );
    fireEvent.click(within(panel).getByRole("button", { name: "Delete" }));

    await waitFor(() => {
      expect(
        within(region).queryByRole("link", { name: "Professional" }),
      ).not.toBeInTheDocument();
    });
    expect(api.calendar.events.map((event) => event.title)).toEqual([
      "Dentist",
    ]);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(confirmed).not.toHaveBeenCalled();
    confirmed.mockRestore();
  });

  it("says when the calendar could not be deleted, and keeps it", async () => {
    renderSection();
    const region = await section();
    fireEvent.click(
      within(region).getByRole("button", { name: "Edit Professional" }),
    );
    const panel = screen.getByRole("dialog", { name: "Edit calendar" });
    fireEvent.click(
      within(panel).getByRole("button", { name: "Delete calendar" }),
    );
    api.offline = true;

    fireEvent.click(within(panel).getByRole("button", { name: "Delete" }));

    expect(
      await within(panel).findByText("Couldn't delete the calendar"),
    ).toBeInTheDocument();
    expect(api.calendar.calendars).toHaveLength(2);
  });

  it("shows what the API refuses under the name", async () => {
    renderSection();
    const region = await section();
    fireEvent.click(
      within(region).getByRole("button", { name: "Add calendar" }),
    );
    const panel = screen.getByRole("dialog", { name: "New calendar" });
    api.calendar.refuseNextSave([
      { path: "name", message: "must be between 1 and 40 characters" },
    ]);

    fireEvent.change(within(panel).getByLabelText("Calendar name"), {
      target: { value: "Family" },
    });
    fireEvent.click(within(panel).getByRole("button", { name: "Save" }));

    expect(await within(panel).findByRole("alert")).toHaveTextContent(
      "must be between 1 and 40 characters",
    );
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("says when the calendar could not be saved, and keeps the panel open", async () => {
    renderSection();
    const region = await section();
    fireEvent.click(
      within(region).getByRole("button", { name: "Add calendar" }),
    );
    const panel = screen.getByRole("dialog", { name: "New calendar" });
    fireEvent.change(within(panel).getByLabelText("Calendar name"), {
      target: { value: "Family" },
    });
    api.offline = true;

    fireEvent.click(within(panel).getByRole("button", { name: "Save" }));

    expect(
      await within(panel).findByText("Couldn't save the calendar"),
    ).toBeInTheDocument();
  });

  it("closes without saving on Cancel", async () => {
    renderSection();
    const region = await section();
    fireEvent.click(
      within(region).getByRole("button", { name: "Add calendar" }),
    );

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(api.requestsTo("POST")).toHaveLength(0);
  });

  it("cannot open the panel outside its provider", () => {
    const silenced = vi.spyOn(console, "error").mockImplementation(() => {
      return undefined;
    });
    function Opener(): null {
      useCalendarPanel();
      return null;
    }

    expect(() => render(<Opener />)).toThrow(/inside its provider/);
    silenced.mockRestore();
  });
});
