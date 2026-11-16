import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FakeApi } from "../../../test/fake-api";
import { findDayCards, renderToday } from "../../../test/render-today";

const TODAY = "2026-11-11";
const YESTERDAY = "2026-11-10";
const NO_TIMES = { beer: [], wine: [], spirits: [] };

let api: FakeApi;
let clock: Date;

beforeEach(() => {
  api = new FakeApi(TODAY);
  api.install();
  clock = new Date("2026-11-11T15:28:07.000Z");
});

afterEach(() => {
  vi.unstubAllGlobals();
});

async function openPanel(): Promise<void> {
  renderToday({ now: () => clock });
  await findDayCards();
  fireEvent.click(screen.getByRole("button", { name: "Log day" }));
}

function plus(drink: string): void {
  fireEvent.click(screen.getByRole("button", { name: `Add one ${drink}` }));
}

function minus(drink: string): void {
  fireEvent.click(screen.getByRole("button", { name: `Remove one ${drink}` }));
}

function lastDrink(): HTMLElement {
  return screen.getByRole("button", { name: /^Last drink at: / });
}

function editLastDrink(text: string): HTMLElement {
  fireEvent.click(lastDrink());
  const field = screen.getByRole("textbox", { name: "Last drink at" });
  fireEvent.change(field, { target: { value: text } });
  fireEvent.keyDown(field, { key: "Enter" });
  return field;
}

function alcoholHeading(): HTMLElement {
  const heading = screen.getByRole("heading", { name: "Alcohol" });
  return heading.parentElement ?? heading;
}

async function savedTimes(): Promise<unknown> {
  await screen.findByText("Saved");
  return (api.lastSavedBody() as { drinkTimes: unknown }).drinkTimes;
}

describe("the time of an alcoholic drink", () => {
  it("is recorded as the current time when a beer is added today, and shown on 24 hours", async () => {
    await openPanel();

    plus("Beer");

    expect(lastDrink()).toHaveTextContent("16:28");
    expect(alcoholHeading()).toHaveTextContent("Alcohol·Last drink at 16:28");
    expect(alcoholHeading()).toContainElement(lastDrink());
    expect(await savedTimes()).toEqual({
      ...NO_TIMES,
      beer: ["2026-11-11T15:28:07.000Z"],
    });
  });

  it("sits on the Alcohol heading and no longer in a drink tile, so the alcoholic tiles hold the same rows", async () => {
    await openPanel();
    plus("Beer");

    const tileOf = (drink: string): HTMLElement | null =>
      screen
        .getByRole("button", { name: `Add one ${drink}` })
        .closest('div[class*="tile"]');
    for (const drink of ["Beer", "Wine", "Spirits"]) {
      expect(tileOf(drink)).not.toBeNull();
      expect(tileOf(drink)).not.toHaveTextContent("Last drink at");
    }
    expect(screen.getAllByText(/Last drink at/)).toHaveLength(1);
    expect(
      screen.getByRole("heading", { name: "Every day" }).parentElement,
    ).not.toHaveTextContent("Last drink at");
  });

  it("is not shown while the day holds no alcoholic drink, nor for a drink without alcohol", async () => {
    await openPanel();

    expect(screen.queryByText(/Last drink at/)).not.toBeInTheDocument();
    plus("Water");
    plus("Coffee");
    plus("Soda");

    expect(screen.queryByText(/Last drink at/)).not.toBeInTheDocument();
    expect(await savedTimes()).toEqual(NO_TIMES);
  });

  it("shows the latest of several drinks and goes back to the previous one after a removal", async () => {
    await openPanel();

    plus("Beer");
    clock = new Date("2026-11-11T17:05:00.000Z");
    plus("Beer");
    expect(lastDrink()).toHaveTextContent("18:05");

    minus("Beer");

    expect(lastDrink()).toHaveTextContent("16:28");
    expect(await savedTimes()).toEqual({
      ...NO_TIMES,
      beer: ["2026-11-11T15:28:07.000Z"],
    });
  });

  it("disappears with the last alcoholic drink of the day", async () => {
    await openPanel();

    plus("Wine");
    minus("Wine");

    expect(screen.queryByText(/Last drink at/)).not.toBeInTheDocument();
    await waitFor(() => {
      expect(api.requestsTo("PUT").length).toBeGreaterThan(0);
    });
    expect((api.lastSavedBody() as { drinkTimes: unknown }).drinkTimes).toEqual(
      NO_TIMES,
    );
  });

  it("accepts an edit in 24-hour format, which moves the latest drink of the day", async () => {
    await openPanel();
    plus("Beer");
    clock = new Date("2026-11-11T17:05:00.000Z");
    plus("Beer");

    editLastDrink("17:40");

    expect(lastDrink()).toHaveTextContent("17:40");
    expect(await savedTimes()).toEqual({
      ...NO_TIMES,
      beer: ["2026-11-11T15:28:07.000Z", "2026-11-11T16:40:00.000Z"],
    });
  });

  it("refuses a time that is not on 24 hours and a time later than now", async () => {
    await openPanel();
    plus("Beer");

    const field = editLastDrink("25:10");
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Use HH:MM, from 00:00 to 23:59",
    );
    fireEvent.change(field, { target: { value: "23:00" } });
    fireEvent.keyDown(field, { key: "Enter" });
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Can't be later than now",
    );
    fireEvent.keyDown(field, { key: "Escape" });

    expect(lastDrink()).toHaveTextContent("16:28");
  });

  it("is one time per day: the latest of all types, while each type keeps its own stored times", async () => {
    await openPanel();

    plus("Beer");
    clock = new Date("2026-11-11T19:00:00.000Z");
    plus("Spirits");

    expect(
      screen.getAllByRole("button", { name: /^Last drink at: / }),
    ).toHaveLength(1);
    expect(lastDrink()).toHaveTextContent("20:00");
    expect(await savedTimes()).toEqual({
      beer: ["2026-11-11T15:28:07.000Z"],
      wine: [],
      spirits: ["2026-11-11T19:00:00.000Z"],
    });
  });

  it("moves the latest drink of the day when it is edited, whatever its type", async () => {
    await openPanel();
    plus("Beer");
    clock = new Date("2026-11-11T19:00:00.000Z");
    plus("Spirits");
    clock = new Date("2026-11-11T20:30:00.000Z");

    editLastDrink("19:20");

    expect(lastDrink()).toHaveTextContent("19:20");
    await waitFor(() => {
      expect(api.day(TODAY).drinkTimes).toEqual({
        beer: ["2026-11-11T15:28:07.000Z"],
        wine: [],
        spirits: ["2026-11-11T18:20:00.000Z"],
      });
    });
  });

  it("goes back to the latest drink that is left when the latest one is removed", async () => {
    await openPanel();
    plus("Beer");
    clock = new Date("2026-11-11T19:00:00.000Z");
    plus("Spirits");

    minus("Spirits");

    expect(lastDrink()).toHaveTextContent("16:28");
  });

  it("lands a time before five on the next calendar day, on the log of the day before", async () => {
    clock = new Date("2026-11-12T01:00:00.000Z");
    await openPanel();

    plus("Beer");
    expect(lastDrink()).toHaveTextContent("02:00");
    editLastDrink("01:30");

    expect(await savedTimes()).toEqual({
      ...NO_TIMES,
      beer: ["2026-11-12T00:30:00.000Z"],
    });
  });
});

describe("a drink without a recorded time", () => {
  it("shows an empty field, not an estimate, for the drinks that are already there", async () => {
    api.setDay(YESTERDAY, { drinks: [{ type: "beer", quantity: 3 }] });
    await openPanel();
    fireEvent.click(
      within(screen.getByRole("dialog", { name: "Log day" })).getByRole(
        "button",
        { name: "Previous day" },
      ),
    );

    const field = await screen.findByRole("button", {
      name: "Last drink at: not set",
    });

    expect(field).toHaveTextContent("--:--");
  });

  it("gets no time when it is added on a past day, until one is typed", async () => {
    api.setDay(YESTERDAY, { drinks: [{ type: "beer", quantity: 1 }] });
    await openPanel();
    fireEvent.click(
      within(screen.getByRole("dialog", { name: "Log day" })).getByRole(
        "button",
        { name: "Previous day" },
      ),
    );
    await screen.findByRole("button", { name: "Last drink at: not set" });

    plus("Beer");
    expect(lastDrink()).toHaveTextContent("--:--");
    editLastDrink("2215");

    expect(lastDrink()).toHaveTextContent("22:15");
    await waitFor(() => {
      expect(api.day(YESTERDAY).drinkTimes).toEqual({
        ...NO_TIMES,
        beer: ["2026-11-10T21:15:00.000Z"],
      });
    });
    expect(api.day(YESTERDAY).totals.alcoholicDrinks).toBe(2);
  });

  it("gets no time from a stamp outside the window of the log that is open", async () => {
    clock = new Date("2026-11-12T08:00:00.000Z");
    await openPanel();

    plus("Beer");

    expect(lastDrink()).toHaveTextContent("--:--");
    expect(await savedTimes()).toEqual(NO_TIMES);
  });

  it("gives a typed time to the first alcoholic type that holds a drink", async () => {
    api.setDay(YESTERDAY, {
      drinks: [
        { type: "wine", quantity: 2 },
        { type: "spirits", quantity: 1 },
      ],
    });
    await openPanel();
    fireEvent.click(
      within(screen.getByRole("dialog", { name: "Log day" })).getByRole(
        "button",
        { name: "Previous day" },
      ),
    );
    await screen.findByRole("button", { name: "Last drink at: not set" });

    editLastDrink("21:45");

    await waitFor(() => {
      expect(api.day(YESTERDAY).drinkTimes).toEqual({
        ...NO_TIMES,
        wine: ["2026-11-10T20:45:00.000Z"],
      });
    });
  });
});
