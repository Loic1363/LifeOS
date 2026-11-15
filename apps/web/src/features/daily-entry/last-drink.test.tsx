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

function lastDrink(drink: string): HTMLElement {
  return screen.getByRole("button", {
    name: new RegExp(`^${drink}, last drink at: `),
  });
}

function editLastDrink(drink: string, text: string): HTMLElement {
  fireEvent.click(lastDrink(drink));
  const field = screen.getByRole("textbox", {
    name: `${drink}, last drink at`,
  });
  fireEvent.change(field, { target: { value: text } });
  fireEvent.keyDown(field, { key: "Enter" });
  return field;
}

async function savedTimes(): Promise<unknown> {
  await screen.findByText("Saved");
  return (api.lastSavedBody() as { drinkTimes: unknown }).drinkTimes;
}

describe("the time of an alcoholic drink", () => {
  it("is recorded as the current time when a beer is added today, and shown on 24 hours", async () => {
    await openPanel();

    plus("Beer");

    expect(lastDrink("Beer")).toHaveTextContent("16:28");
    expect(lastDrink("Beer").parentElement).toHaveTextContent(
      "Last drink at 16:28",
    );
    expect(await savedTimes()).toEqual({
      ...NO_TIMES,
      beer: ["2026-11-11T15:28:07.000Z"],
    });
  });

  it("is not shown while the tile holds no drink, nor for a drink without alcohol", async () => {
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
    expect(lastDrink("Beer")).toHaveTextContent("18:05");

    minus("Beer");

    expect(lastDrink("Beer")).toHaveTextContent("16:28");
    expect(await savedTimes()).toEqual({
      ...NO_TIMES,
      beer: ["2026-11-11T15:28:07.000Z"],
    });
  });

  it("disappears with the last drink of the type", async () => {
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

  it("accepts an edit in 24-hour format, which moves the latest drink of that type", async () => {
    await openPanel();
    plus("Beer");
    clock = new Date("2026-11-11T17:05:00.000Z");
    plus("Beer");

    editLastDrink("Beer", "17:40");

    expect(lastDrink("Beer")).toHaveTextContent("17:40");
    expect(await savedTimes()).toEqual({
      ...NO_TIMES,
      beer: ["2026-11-11T15:28:07.000Z", "2026-11-11T16:40:00.000Z"],
    });
  });

  it("refuses a time that is not on 24 hours and a time later than now", async () => {
    await openPanel();
    plus("Beer");

    const field = editLastDrink("Beer", "25:10");
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Use HH:MM, from 00:00 to 23:59",
    );
    fireEvent.change(field, { target: { value: "23:00" } });
    fireEvent.keyDown(field, { key: "Enter" });
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Can't be later than now",
    );
    fireEvent.keyDown(field, { key: "Escape" });

    expect(lastDrink("Beer")).toHaveTextContent("16:28");
  });

  it("keeps a time per type", async () => {
    await openPanel();

    plus("Beer");
    clock = new Date("2026-11-11T19:00:00.000Z");
    plus("Spirits");

    expect(lastDrink("Beer")).toHaveTextContent("16:28");
    expect(lastDrink("Spirits")).toHaveTextContent("20:00");
    expect(await savedTimes()).toEqual({
      beer: ["2026-11-11T15:28:07.000Z"],
      wine: [],
      spirits: ["2026-11-11T19:00:00.000Z"],
    });
  });

  it("lands a time before five on the next calendar day, on the log of the day before", async () => {
    clock = new Date("2026-11-12T01:00:00.000Z");
    await openPanel();

    plus("Beer");
    expect(lastDrink("Beer")).toHaveTextContent("02:00");
    editLastDrink("Beer", "01:30");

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
      name: "Beer, last drink at: not set",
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
    await screen.findByRole("button", { name: "Beer, last drink at: not set" });

    plus("Beer");
    expect(lastDrink("Beer")).toHaveTextContent("--:--");
    editLastDrink("Beer", "2215");

    expect(lastDrink("Beer")).toHaveTextContent("22:15");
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

    expect(lastDrink("Beer")).toHaveTextContent("--:--");
    expect(await savedTimes()).toEqual(NO_TIMES);
  });
});
