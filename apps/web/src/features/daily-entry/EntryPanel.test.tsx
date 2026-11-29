import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FakeApi } from "../../../test/fake-api";
import {
  dayLine,
  findDayList,
  kpi,
  renderToday,
} from "../../../test/render-today";

const TODAY = "2026-11-11";
const YESTERDAY = "2026-11-10";
const TODAY_PATH = `/api/days/${TODAY}`;
const EVENING = new Date("2026-11-11T18:30:00.000Z");

let api: FakeApi;

beforeEach(() => {
  api = new FakeApi(TODAY);
  api.install();
  clock = EVENING;
});

afterEach(() => {
  vi.unstubAllGlobals();
});

let clock: Date;

async function openPanel(): Promise<HTMLElement> {
  renderToday({ now: () => clock });
  await findDayList();
  fireEvent.click(screen.getByRole("button", { name: "Log day" }));
  return screen.getByRole("dialog", { name: "Log day" });
}

function type(field: HTMLElement, text: string): void {
  fireEvent.change(field, { target: { value: text } });
}

function plus(drink: string): HTMLElement {
  return screen.getByRole("button", { name: `Add one ${drink}` });
}

function minus(drink: string): HTMLElement {
  return screen.getByRole("button", { name: `Remove one ${drink}` });
}

function quantity(drink: string): string | null {
  return screen.getByRole("status", { name: `${drink} quantity` }).textContent;
}

function score(group: string, value: string): HTMLElement {
  return within(screen.getByRole("radiogroup", { name: group })).getByRole(
    "radio",
    { name: value },
  );
}

function editAbv(drink: string, text: string): void {
  fireEvent.click(
    screen.getByRole("button", { name: new RegExp(`^${drink} ABV: `) }),
  );
  const field = screen.getByRole("textbox", { name: `${drink} ABV` });
  type(field, text);
  fireEvent.keyDown(field, { key: "Enter" });
}

function outingsCard(): HTMLElement {
  return screen.getByRole("region", { name: "Outings" });
}

function addOuting(description?: string): void {
  fireEvent.click(screen.getByRole("button", { name: "Add outing" }));
  if (description !== undefined) {
    type(screen.getByRole("textbox", { name: "Description" }), description);
  }
}

function enterPeople(text: string): void {
  const field = screen.getByRole("combobox", { name: "People" });
  type(field, text);
  fireEvent.blur(field);
}

function enterTime(label: string, text: string): void {
  const field = screen.getByLabelText(label);
  type(field, text);
  fireEvent.blur(field);
}

function outingRow(name: RegExp): HTMLElement {
  return within(outingsCard()).getByRole("button", { name });
}

function alcoholLine(): HTMLElement {
  return screen.getByText(
    (_, element) =>
      element?.tagName === "P" &&
      element.textContent.startsWith("Today ") &&
      element.textContent.includes("This week"),
  );
}

async function savedBody(): Promise<Record<string, unknown>> {
  await screen.findByText("Saved");
  return api.lastSavedBody() as Record<string, unknown>;
}

describe("the typical day", () => {
  it("is entered in 10 interactions and saved as one grouped day", async () => {
    await openPanel();
    let interactions = 0;
    const act = (interaction: () => void): void => {
      interactions += 1;
      interaction();
    };

    expect(screen.getByRole("textbox", { name: "Weight" })).toHaveFocus();
    act(() => {
      type(screen.getByRole("textbox", { name: "Weight" }), "82.45");
    });
    act(() => fireEvent.click(plus("Beer")));
    act(() => fireEvent.click(plus("Beer")));
    act(() => fireEvent.click(plus("Beer")));
    act(() => fireEvent.click(plus("Coffee")));
    act(() => fireEvent.click(plus("Coffee")));
    act(() => {
      fireEvent.click(screen.getByRole("button", { name: "Add outing" }));
    });
    expect(screen.getByRole("textbox", { name: "Description" })).toHaveFocus();
    act(() => {
      type(
        screen.getByRole("textbox", { name: "Description" }),
        "Dinner at Lea's",
      );
    });
    act(() => fireEvent.click(score("Mood", "4")));
    act(() => fireEvent.click(score("Energy", "3")));

    expect(interactions).toBe(10);
    expect(await savedBody()).toEqual({
      weightKg: 82.45,
      drinks: [
        { type: "coffee", sizeMl: null, abvPercent: null, quantity: 2 },
        { type: "beer", sizeMl: 500, abvPercent: 5, quantity: 3 },
      ],
      drinkTimes: {
        beer: [
          EVENING.toISOString(),
          EVENING.toISOString(),
          EVENING.toISOString(),
        ],
        wine: [],
        spirits: [],
      },
      outings: [
        { description: "Dinner at Lea's", start: null, end: null, people: [] },
      ],
      mood: 4,
      energy: 3,
      memo: null,
    });
    expect(api.day(TODAY).totals.alcoholUnits).toBeCloseTo(5.9175);
  });
});

describe("autosave", () => {
  it("saves several quick changes with one request and shows its status", async () => {
    await openPanel();
    expect(screen.queryByText("Saved")).not.toBeInTheDocument();

    fireEvent.click(plus("Water"));
    fireEvent.click(plus("Water"));
    fireEvent.click(plus("Water"));
    expect(screen.getByText("Saving…")).toBeInTheDocument();

    expect(await savedBody()).toMatchObject({
      drinks: [{ type: "water", sizeMl: 250, abvPercent: null, quantity: 3 }],
    });
    expect(api.requestsTo("PUT", TODAY_PATH)).toHaveLength(1);
  });

  it("updates the page behind the panel once the day is saved", async () => {
    await openPanel();

    type(screen.getByRole("textbox", { name: "Weight" }), "82,1");

    expect(dayLine("Weight")).toHaveTextContent("Not logged");
    await screen.findByText("Saved");
    await waitFor(() => {
      expect(kpi("Weight")).toHaveTextContent("82.1");
    });
    expect(screen.queryByRole("listitem", { name: "Weight" })).toBeNull();
  });

  it("shows the API's error under the field and no retry", async () => {
    await openPanel();

    type(screen.getByRole("textbox", { name: "Weight" }), "500");

    const error = await screen.findByRole("alert");
    expect(error).toHaveTextContent("Too big: expected number to be <=300");
    expect(screen.getByRole("textbox", { name: "Weight" })).toBeInvalid();
    expect(
      screen.getByRole("textbox", { name: "Weight" }),
    ).toHaveAccessibleDescription("Too big: expected number to be <=300");
    expect(screen.getByText("Couldn't save")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Retry" }),
    ).not.toBeInTheDocument();

    type(screen.getByRole("textbox", { name: "Weight" }), "82");
    await screen.findByText("Saved");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("shows an ABV error on the row of its serving", async () => {
    await openPanel();

    editAbv("Beer", "90");
    fireEvent.click(plus("Beer"));

    const drinks = screen.getByRole("region", { name: "Drinks" });
    expect(await within(drinks).findByRole("alert")).toHaveTextContent(
      "Too big: expected number to be <=70",
    );
  });

  it("says it could not save while the API is away, and saves on retry", async () => {
    await openPanel();
    api.offline = true;

    fireEvent.click(plus("Coffee"));

    expect(await screen.findByText("Couldn't save")).toBeInTheDocument();
    expect(quantity("Coffee")).toBe("1");

    api.offline = false;
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));

    expect(await savedBody()).toMatchObject({
      drinks: [{ type: "coffee", quantity: 1 }],
    });
    expect(api.day(TODAY).totals.coffeeCups).toBe(1);
  });

  it("loses nothing when the panel closes before the pause is over", async () => {
    const panel = await openPanel();

    fireEvent.click(plus("Coffee"));
    fireEvent.click(
      within(panel).getByRole("button", { name: "Close the entry panel" }),
    );

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await waitFor(() => {
      expect(dayLine("Drinks")).toHaveTextContent("Coffee 1 cup");
    });
    expect(api.requestsTo("PUT", TODAY_PATH)).toHaveLength(1);
  });

  it("loses nothing when the panel closes while a save is in flight", async () => {
    const panel = await openPanel();
    fireEvent.click(plus("Coffee"));
    await waitFor(() => {
      expect(api.requestsTo("PUT", TODAY_PATH)).toHaveLength(1);
    });
    api.holdAnswers();
    fireEvent.click(plus("Coffee"));

    fireEvent.click(
      within(panel).getByRole("button", { name: "Close the entry panel" }),
    );
    api.releaseAnswers();

    await waitFor(() => {
      expect(dayLine("Drinks")).toHaveTextContent("Coffee 2 cups");
    });
    expect(api.day(TODAY).totals.coffeeCups).toBe(2);
  });

  it("reports a failed save next to Log day once the panel is closed", async () => {
    const panel = await openPanel();
    api.offline = true;
    fireEvent.click(plus("Coffee"));
    fireEvent.click(
      within(panel).getByRole("button", { name: "Close the entry panel" }),
    );

    expect(await screen.findByText("Couldn't save")).toBeInTheDocument();
    api.offline = false;
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));

    await waitFor(() => {
      expect(dayLine("Drinks")).toHaveTextContent("Coffee 1 cup");
    });
    expect(screen.queryByText("Couldn't save")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Log day" }));
    expect(quantity("Coffee")).toBe("1");
  });

  it("reloads a saved day identically", async () => {
    api.setDay(TODAY, {
      weightKg: 82.45,
      drinks: [
        { type: "beer", quantity: 3 },
        { type: "beer", sizeMl: 330, quantity: 1, abvPercent: 8.5 },
        { type: "coffee", quantity: 2 },
      ],
      outings: [
        {
          description: "Shopping at Rive Gauche",
          start: "13:00",
          end: "16:00",
          people: ["Romain", "Sarah"],
        },
        {
          description: "Birthday",
          start: "22:00",
          end: "02:30",
          people: ["Romain"],
        },
      ],
      mood: 4,
      energy: 2,
      memo: "Late night",
    });
    await openPanel();

    expect(screen.getByRole("textbox", { name: "Weight" })).toHaveValue(
      "82.45",
    );
    expect(quantity("Beer")).toBe("3");
    expect(quantity("Coffee")).toBe("2");
    expect(quantity("Beer 33 cl · 8.5 %")).toBe("1");
    expect(
      within(outingsCard())
        .getAllByRole("listitem")
        .map((row) => row.textContent),
    ).toEqual([
      "Shopping at Rive Gauche13:00–16:00 · with Romain, Sarah",
      "Birthday22:00–02:30, ends next day · with Romain",
    ]);
    fireEvent.click(outingRow(/^Birthday/));
    expect(screen.getByRole("textbox", { name: "Description" })).toHaveValue(
      "Birthday",
    );
    expect(screen.getByLabelText("Start")).toHaveValue("22:00");
    expect(screen.getByLabelText("End")).toHaveValue("02:30");
    expect(screen.getByText("Ends next day")).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "People" })).toHaveValue(
      "Romain",
    );
    expect(score("Mood", "4")).toBeChecked();
    expect(score("Energy", "2")).toBeChecked();
    expect(screen.getByRole("textbox", { name: "Memo" })).toHaveValue(
      "Late night",
    );
    expect(api.requestsTo("PUT")).toHaveLength(0);
  });
});

describe("drinks", () => {
  it("lists one tile per type in the catalog order, in two groups", async () => {
    const panel = await openPanel();

    const drinks = within(panel).getByRole("region", { name: "Drinks" });
    expect(
      within(drinks)
        .getAllByRole("group")
        .map((row) => row.getAttribute("aria-label")),
    ).toEqual(["Water", "Coffee", "Soda", "Beer", "Wine", "Spirits"]);
    expect(
      within(drinks)
        .getAllByRole("heading", { level: 4 })
        .map((heading) => heading.textContent),
    ).toEqual(["Every day", "Alcohol"]);
    expect(
      within(drinks).getByRole("group", { name: "Water" }),
    ).toHaveAttribute("data-density", "tile");
  });

  it("shows the day's total under the name, and the drinks tint once a type has a quantity", async () => {
    await openPanel();
    const water = screen.getByRole("group", { name: "Water" });
    expect(water).not.toHaveAttribute("data-highlight");
    expect(water).toHaveTextContent(/^Water0/);

    for (let glass = 0; glass < 8; glass += 1) {
      fireEvent.click(plus("Water"));
    }
    fireEvent.click(plus("Coffee"));
    fireEvent.click(plus("Coffee"));
    fireEvent.click(plus("Beer"));

    expect(water).toHaveAttribute("data-highlight", "drinks");
    expect(water).toHaveTextContent(/^Water2 L/);
    expect(screen.getByRole("group", { name: "Coffee" })).toHaveTextContent(
      /^Coffee2 cups/,
    );
    expect(screen.getByRole("group", { name: "Beer" })).toHaveTextContent(
      /^Beer50 cl/,
    );
    expect(
      screen
        .getByRole("region", { name: "Drinks" })
        .querySelector('[data-part="card-header"]'),
    ).toHaveTextContent("2 L water · 2 cups · 50 cl beer");
  });

  it("shows the size each + adds as a pill, coffee has none", async () => {
    await openPanel();

    expect(
      screen.getByText("25 cl", { selector: "[data-static]" }),
    ).toHaveAttribute("aria-label", "25 cl");
    expect(
      screen.getByText("12.5 cl", { selector: "[data-static]" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("4 cl", { selector: "[data-static]" }),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole("group", { name: "Coffee" })).queryByText(/cl/),
    ).toBeNull();
  });

  it("adds up today's drinks and the week against the max", async () => {
    api.setGoals({ weeklyDrinkLimit: 2 });
    await openPanel();
    await waitFor(() => {
      expect(alcoholLine()).toHaveTextContent("This week 0 of 2 max");
    });
    expect(alcoholLine()).toHaveTextContent("Today 0 drinks · 0 kcal");

    fireEvent.click(plus("Beer"));
    fireEvent.click(plus("Beer"));

    await screen.findByText("Saved");
    await waitFor(() => {
      expect(alcoholLine()).toHaveTextContent("Today 2 drinks · 430 kcal");
    });
    await waitFor(() => {
      expect(alcoholLine()).toHaveTextContent("This week 2 of 2 max");
    });

    fireEvent.click(plus("Beer"));

    await waitFor(() => {
      expect(alcoholLine()).toHaveTextContent(
        "This week 3 of 2 max · 1 over your max",
      );
    });
    expect(alcoholLine()).toHaveTextContent("Today 3 drinks · 645 kcal");
    expect(alcoholLine()).not.toHaveTextContent(/left|units/i);
  });

  it("names the day and the week of the alcohol line on a day of a past week", async () => {
    api.setDay("2026-11-03", { drinks: [{ type: "beer", quantity: 2 }] });
    api.setGoals({ weeklyDrinkLimit: 7 });
    renderToday();
    await findDayList();
    fireEvent.change(screen.getByLabelText("Jump to a day"), {
      target: { value: "2026-11-03" },
    });
    await screen.findByRole("heading", { level: 1, name: "Tue 3 Nov" });
    fireEvent.click(screen.getByRole("button", { name: "Log day" }));

    await waitFor(() => {
      expect(
        screen.getByText(
          (_, element) =>
            element?.tagName === "P" &&
            element.textContent.startsWith("This day "),
        ),
      ).toHaveTextContent("This day 2 drinks · 430 kcalWeek 45 2 of 7 max");
    });
  });

  it("offers size chips with the default size preselected", async () => {
    await openPanel();

    const beer = within(screen.getByRole("radiogroup", { name: "Beer size" }));
    expect(beer.getAllByRole("radio").map((chip) => chip.textContent)).toEqual([
      "50",
      "33",
      "25 cl",
    ]);
    expect(beer.getByRole("radio", { name: "50 cl" })).toBeChecked();
    const soda = within(screen.getByRole("radiogroup", { name: "Soda size" }));
    expect(soda.getAllByRole("radio").map((chip) => chip.textContent)).toEqual([
      "33",
      "25 cl",
    ]);
    expect(soda.getByRole("radio", { name: "33 cl" })).toBeChecked();
    expect(screen.queryByRole("radiogroup", { name: "Water size" })).toBeNull();
    expect(screen.queryByRole("radiogroup", { name: "Wine size" })).toBeNull();
  });

  it("opens a tile on the size the day already uses", async () => {
    api.setDay(TODAY, {
      drinks: [{ type: "beer", sizeMl: 330, quantity: 3, abvPercent: 5 }],
    });
    await openPanel();

    expect(quantity("Beer")).toBe("3");
    expect(
      within(screen.getByRole("radiogroup", { name: "Beer size" })).getByRole(
        "radio",
        { name: "33 cl" },
      ),
    ).toBeChecked();
    expect(screen.getByRole("group", { name: "Beer" })).toHaveTextContent(
      /^Beer99 cl/,
    );
  });

  it("counts each size on its own", async () => {
    await openPanel();
    fireEvent.click(plus("Beer"));
    fireEvent.click(plus("Beer"));

    fireEvent.click(
      within(screen.getByRole("radiogroup", { name: "Beer size" })).getByRole(
        "radio",
        { name: "33 cl" },
      ),
    );
    expect(quantity("Beer")).toBe("0");
    fireEvent.click(plus("Beer"));
    expect(quantity("Beer")).toBe("1");
    expect(
      within(screen.getByRole("radiogroup", { name: "Beer size" }))
        .getAllByRole("radio")
        .map((chip) => chip.textContent),
    ).toEqual(["502", "33", "25 cl"]);

    expect((await savedBody())["drinks"]).toEqual([
      { type: "beer", sizeMl: 500, abvPercent: 5, quantity: 2 },
      { type: "beer", sizeMl: 330, abvPercent: 5, quantity: 1 },
    ]);
  });

  it("applies an edited ABV to the next servings and shows the others inside the tile", async () => {
    await openPanel();
    expect(
      screen.getByRole("button", { name: "Beer ABV: 5 %" }),
    ).toHaveTextContent("5 %");
    expect(
      screen.getByRole("button", { name: "Wine ABV: 12 %" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Spirits ABV: 40 %" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Water ABV/ })).toBeNull();
    fireEvent.click(plus("Beer"));
    fireEvent.click(plus("Beer"));

    editAbv("Beer", "8,5");
    expect(
      screen.getByRole("button", { name: "Beer ABV: 8.5 %" }),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole("group", { name: "Beer" })).getByRole("group", {
        name: "Beer 50 cl · 5 %",
      }),
    ).toBeInTheDocument();
    expect(quantity("Beer")).toBe("0");
    expect(quantity("Beer 50 cl · 5 %")).toBe("2");
    fireEvent.click(plus("Beer"));

    expect((await savedBody())["drinks"]).toEqual([
      { type: "beer", sizeMl: 500, abvPercent: 5, quantity: 2 },
      { type: "beer", sizeMl: 500, abvPercent: 8.5, quantity: 1 },
    ]);

    fireEvent.click(minus("Beer 50 cl · 5 %"));
    fireEvent.click(minus("Beer 50 cl · 5 %"));
    expect(
      screen.queryByRole("group", { name: "Beer 50 cl · 5 %" }),
    ).not.toBeInTheDocument();
  });

  it("cannot add a serving while its ABV is not a number", async () => {
    await openPanel();

    editAbv("Wine", "");

    expect(plus("Wine")).toBeDisabled();
    expect(screen.getByRole("alert")).toHaveTextContent("Enter a number");
    fireEvent.click(screen.getByRole("button", { name: "Wine ABV: – %" }));
    const field = screen.getByRole("textbox", { name: "Wine ABV" });
    type(field, "12.55");
    expect(field).toHaveValue("");
    fireEvent.keyDown(field, { key: "Escape" });
    expect(screen.getByRole("dialog", { name: "Log day" })).toBeInTheDocument();
  });

  it("adds and removes with the + and - keys on a focused row", async () => {
    await openPanel();
    const add = plus("Coffee");
    add.focus();

    fireEvent.keyDown(add, { key: "+" });
    fireEvent.keyDown(add, { key: "+" });
    fireEvent.keyDown(add, { key: "-" });

    expect(quantity("Coffee")).toBe("1");
    expect(minus("Water")).toBeDisabled();
    expect(await savedBody()).toMatchObject({
      drinks: [{ type: "coffee", quantity: 1 }],
    });
  });
});

describe("the outings", () => {
  it("holds a new outing back until it has a description and keeps saving the rest", async () => {
    await openPanel();
    expect(screen.queryByRole("textbox", { name: "Description" })).toBeNull();
    expect(within(outingsCard()).getByText("No outing")).toBeInTheDocument();

    addOuting();
    expect(
      screen.getByText("Add a description to save the outing"),
    ).toBeInTheDocument();
    fireEvent.click(score("Mood", "3"));

    expect(await savedBody()).toMatchObject({ outings: [], mood: 3 });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    type(screen.getByRole("textbox", { name: "Description" }), "Dinner");
    expect(
      screen.queryByText("Add a description to save the outing"),
    ).not.toBeInTheDocument();
    await waitFor(() => {
      expect(api.day(TODAY).outings).toEqual([
        {
          description: "Dinner",
          start: null,
          end: null,
          endsNextDay: false,
          people: [],
        },
      ]);
    });
  });

  it("saves several outings of a day with their times and people", async () => {
    await openPanel();

    addOuting("Shopping at Rive Gauche");
    enterTime("Start", "1300");
    enterTime("End", "16:00");
    enterPeople("Romain, Sarah");
    addOuting("Bar with friends");
    enterTime("Start", "22:00");
    enterPeople("romain");

    await waitFor(() => {
      expect(api.day(TODAY).outings).toEqual([
        {
          description: "Shopping at Rive Gauche",
          start: "13:00",
          end: "16:00",
          endsNextDay: false,
          people: ["Romain", "Sarah"],
        },
        {
          description: "Bar with friends",
          start: "22:00",
          end: null,
          endsNextDay: false,
          people: ["Romain"],
        },
      ]);
    });
    expect(
      within(outingsCard()).getByText("2 outings · Romain, Sarah"),
    ).toBeInTheDocument();
    expect(outingRow(/^Shopping at Rive Gauche/)).toHaveTextContent(
      "Shopping at Rive Gauche13:00–16:00 · with Romain, Sarah",
    );
  });

  it("opens one outing at a time, the others staying rows", async () => {
    api.setDay(TODAY, {
      outings: [{ description: "Shopping" }, { description: "Bar" }],
    });
    await openPanel();
    expect(screen.queryByRole("textbox", { name: "Description" })).toBeNull();

    fireEvent.click(outingRow(/^Shopping/));
    expect(outingRow(/^Shopping/)).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("textbox", { name: "Description" })).toHaveValue(
      "Shopping",
    );

    fireEvent.click(outingRow(/^Bar/));
    expect(outingRow(/^Shopping/)).toHaveAttribute("aria-expanded", "false");
    expect(
      screen.getAllByRole("textbox", { name: "Description" }),
    ).toHaveLength(1);
    expect(screen.getByRole("textbox", { name: "Description" })).toHaveValue(
      "Bar",
    );

    fireEvent.click(outingRow(/^Bar/));
    expect(screen.queryByRole("textbox", { name: "Description" })).toBeNull();
    expect(api.requestsTo("PUT")).toHaveLength(0);
  });

  it("marks an end earlier than the start as ending the next day", async () => {
    await openPanel();
    addOuting("Party");

    enterTime("Start", "22:00");
    enterTime("End", "23:30");
    expect(screen.queryByText("Ends next day")).not.toBeInTheDocument();
    enterTime("End", "02:30");
    expect(screen.getByText("Ends next day")).toBeInTheDocument();

    await waitFor(() => {
      expect(api.day(TODAY).outings).toEqual([
        {
          description: "Party",
          start: "22:00",
          end: "02:30",
          endsNextDay: true,
          people: [],
        },
      ]);
    });
  });

  it("holds an end back until there is a start, and refuses an end equal to the start", async () => {
    await openPanel();
    addOuting("Dinner");

    enterTime("End", "23:00");
    expect(
      screen.getByText("Add a start time to save the end"),
    ).toBeInTheDocument();
    expect(await savedBody()).toMatchObject({
      outings: [{ description: "Dinner", start: null, end: null }],
    });

    enterTime("Start", "23:00");
    expect(screen.getByText("Must differ from the end")).toBeInTheDocument();
    expect(screen.getByLabelText("Start")).toHaveValue("");

    enterTime("Start", "20:00");
    expect(
      screen.queryByText("Add a start time to save the end"),
    ).not.toBeInTheDocument();
    await waitFor(() => {
      expect(api.day(TODAY).outings[0]).toMatchObject({
        start: "20:00",
        end: "23:00",
      });
    });

    enterTime("End", "20:00");
    expect(screen.getByText("Must differ from the start")).toBeInTheDocument();
    expect(screen.getByLabelText("End")).toHaveValue("23:00");
  });

  it("clears a time when its field is emptied", async () => {
    api.setDay(TODAY, {
      outings: [{ description: "Dinner", start: "20:00", end: "23:00" }],
    });
    await openPanel();
    fireEvent.click(outingRow(/^Dinner/));

    enterTime("End", "");

    await waitFor(() => {
      expect(api.day(TODAY).outings[0]).toMatchObject({
        start: "20:00",
        end: null,
      });
    });
    expect(outingRow(/^Dinner/)).toHaveTextContent("Dinnerfrom 20:00");
  });

  it("limits the description to 120 characters and counts near the limit", async () => {
    await openPanel();
    addOuting();
    const description = screen.getByRole("textbox", { name: "Description" });

    expect(description).toHaveAttribute("maxlength", "120");
    type(description, "x".repeat(99));
    expect(screen.queryByText("99/120")).not.toBeInTheDocument();
    type(description, "x".repeat(100));
    expect(screen.getByText("100/120")).toBeInTheDocument();
  });

  it("offers the names already known for the name being typed, without case or accents", async () => {
    api.setDay(YESTERDAY, {
      outings: [{ description: "Bar", people: ["Romain", "Sarah", "Zoé"] }],
    });
    await openPanel();
    addOuting("Shopping");
    const people = screen.getByRole("combobox", { name: "People" });
    await waitFor(() => {
      expect(api.requestsTo("GET", "/api/people")).toHaveLength(1);
    });

    fireEvent.focus(people);
    type(people, "Romain, ZO");
    const suggestions = await screen.findByRole("listbox", {
      name: "People suggestions",
    });
    expect(
      within(suggestions)
        .getAllByRole("option")
        .map((option) => option.textContent),
    ).toEqual(["Zoé"]);

    fireEvent.click(within(suggestions).getByRole("option", { name: "Zoé" }));

    expect(people).toHaveValue("Romain, Zoé");
    await waitFor(() => {
      expect(api.day(TODAY).outings[0]?.people).toEqual(["Romain", "Zoé"]);
    });
  });

  it("never stores a name while it is being typed: only at a comma, at Enter or Tab, or when the field is left", async () => {
    api.setDay(TODAY, {
      outings: [{ description: "Dinner", people: ["Clara"] }],
    });
    await openPanel();
    fireEvent.click(outingRow(/^Dinner/));
    const people = screen.getByRole("combobox", { name: "People" });
    const storedPeople = (): readonly string[] | undefined =>
      api.day(TODAY).outings[0]?.people;
    const sentPeople = (): unknown[] =>
      api
        .requestsTo("PUT")
        .map(
          (request) =>
            (request.body as { outings: { people: string[] }[] }).outings[0]
              ?.people,
        );

    for (const typed of ["Clara, É", "Clara, Él", "Clara, Élo"]) {
      type(people, typed);
    }
    await new Promise((resolve) => {
      setTimeout(resolve, 80);
    });
    expect(storedPeople()).toEqual(["Clara"]);
    expect(sentPeople().flat()).not.toContain("Élo");

    type(people, "Clara, Élodie");
    type(people, "Clara, Élodie,");
    await waitFor(() => {
      expect(storedPeople()).toEqual(["Clara", "Élodie"]);
    });

    type(people, "Clara, Élodie, Ro");
    type(people, "Clara, Élodie, Romain");
    fireEvent.keyDown(people, { key: "Enter" });
    await waitFor(() => {
      expect(storedPeople()).toEqual(["Clara", "Élodie", "Romain"]);
    });

    type(people, "Clara, Élodie, Romain, Sar");
    type(people, "Clara, Élodie, Romain, Sarah");
    fireEvent.keyDown(people, { key: "Tab" });
    await waitFor(() => {
      expect(storedPeople()).toEqual(["Clara", "Élodie", "Romain", "Sarah"]);
    });

    type(people, "Clara, Élodie, Romain, Sarah, Zo");
    type(people, "Clara, Élodie, Romain, Sarah, Zoé");
    fireEvent.blur(people);
    await waitFor(() => {
      expect(storedPeople()).toEqual([
        "Clara",
        "Élodie",
        "Romain",
        "Sarah",
        "Zoé",
      ]);
    });
    for (const partial of ["É", "Él", "Élo", "Ro", "Sar", "Zo"]) {
      expect(sentPeople().flat()).not.toContain(partial);
    }
  });

  it("leaves a stored name alone while it is being retyped", async () => {
    api.setDay(TODAY, {
      outings: [{ description: "Dinner", people: ["Clara", "Sarah"] }],
    });
    await openPanel();
    fireEvent.click(outingRow(/^Dinner/));
    const people = screen.getByRole("combobox", { name: "People" });
    enterTime("Start", "19:30");
    await waitFor(() => {
      expect(api.day(TODAY).outings[0]?.start).toBe("19:30");
    });

    type(people, "Clara, Sara");
    type(people, "Clara, Sar");
    enterTime("End", "23:00");
    await waitFor(() => {
      expect(api.day(TODAY).outings[0]?.end).toBe("23:00");
    });

    expect(api.day(TODAY).outings[0]?.people).toEqual(["Clara", "Sarah"]);
  });

  it("removes an outing after a confirmation in the page", async () => {
    const confirm = vi.spyOn(window, "confirm");
    api.setDay(TODAY, {
      outings: [{ description: "Shopping" }, { description: "Bar" }],
    });
    await openPanel();
    fireEvent.click(outingRow(/^Shopping/));

    fireEvent.click(screen.getByRole("button", { name: "Remove" }));
    expect(screen.getByText("Remove this outing?")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByText("Remove this outing?")).not.toBeInTheDocument();
    expect(api.requestsTo("PUT")).toHaveLength(0);

    fireEvent.click(screen.getByRole("button", { name: "Remove" }));
    fireEvent.click(screen.getByRole("button", { name: "Remove" }));

    expect(await savedBody()).toMatchObject({
      outings: [{ description: "Bar" }],
    });
    expect(
      within(outingsCard())
        .getAllByRole("listitem")
        .map((row) => row.textContent),
    ).toEqual(["Bar"]);
    expect(within(outingsCard()).getByText("1 outing")).toBeInTheDocument();
    expect(confirm).not.toHaveBeenCalled();
  });

  it("forgets a new outing that is left empty", async () => {
    await openPanel();

    addOuting();
    expect(outingRow(/^New outing/)).toBeInTheDocument();
    fireEvent.click(outingRow(/^New outing/));

    expect(within(outingsCard()).queryByRole("listitem")).toBeNull();
    expect(api.requestsTo("PUT")).toHaveLength(0);
  });

  it("shows the API's error on the field of the outing it belongs to", async () => {
    api.setDay(TODAY, { outings: [{ description: "Shopping" }] });
    await openPanel();
    addOuting("x".repeat(121));

    const error = await within(outingsCard()).findByRole("alert");
    expect(error).toHaveTextContent(
      "Too big: expected string to have <=120 characters",
    );
    expect(screen.getByRole("textbox", { name: "Description" })).toBeInvalid();
    expect(screen.getByText("Couldn't save")).toBeInTheDocument();
  });
});

describe("mood, energy and memo", () => {
  it("offers scores from 1 to 5 and clears a score chosen again", async () => {
    await openPanel();

    for (const group of ["Mood", "Energy"]) {
      expect(
        within(screen.getByRole("radiogroup", { name: group }))
          .getAllByRole("radio")
          .map((segment) => segment.textContent),
      ).toEqual(["1", "2", "3", "4", "5"]);
    }
    fireEvent.click(score("Mood", "4"));
    fireEvent.click(score("Energy", "2"));
    expect(await savedBody()).toMatchObject({ mood: 4, energy: 2 });

    fireEvent.click(score("Mood", "4"));
    expect(score("Mood", "4")).not.toBeChecked();
    await waitFor(() => {
      expect(api.lastSavedBody()).toMatchObject({ mood: null, energy: 2 });
    });
  });

  it("saves the memo and counts near its 2000 characters", async () => {
    await openPanel();
    const memo = screen.getByRole("textbox", { name: "Memo" });

    expect(memo).toHaveAttribute("maxlength", "2000");
    type(memo, "Quiet day");
    expect(screen.queryByText("9/2000")).not.toBeInTheDocument();
    expect(await savedBody()).toMatchObject({ memo: "Quiet day" });

    type(memo, "x".repeat(1800));
    expect(screen.getByText("1800/2000")).toBeInTheDocument();
  });
});

describe("the panel", () => {
  it("lists its sections in order, each under its heading", async () => {
    const panel = await openPanel();

    expect(
      within(panel)
        .getAllByRole("heading", { level: 3 })
        .map((heading) => heading.textContent),
    ).toEqual([
      "Body",
      "Drinks",
      "Outings",
      "Learning",
      "Gym",
      "How do you feel?",
      "Memo",
    ]);
    expect(
      [...panel.querySelectorAll("h3 [data-area]")].map((marker) =>
        marker.getAttribute("data-area"),
      ),
    ).toEqual([
      "body",
      "drinks",
      "social",
      "learning",
      "gym",
      "neutral",
      "neutral",
    ]);
    expect(panel.querySelectorAll("h3 svg")).toHaveLength(0);
  });

  it("shows the day being edited and moves through days without reaching the future", async () => {
    api.setDay(YESTERDAY, { weightKg: 82.45 });
    const panel = await openPanel();

    expect(
      within(panel).getByRole("heading", { level: 2, name: "Wed 11 Nov" }),
    ).toBeInTheDocument();
    expect(within(panel).getByText("Today")).toBeInTheDocument();
    expect(
      within(panel).getByRole("button", { name: "Next day" }),
    ).toBeDisabled();

    fireEvent.click(
      within(panel).getByRole("button", { name: "Previous day" }),
    );
    expect(
      await within(panel).findByRole("heading", {
        level: 2,
        name: "Tue 10 Nov",
      }),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByRole("textbox", { name: "Weight" })).toHaveValue(
        "82.45",
      );
    });
    expect(within(panel).getByText("Yesterday")).toBeInTheDocument();

    fireEvent.click(within(panel).getByRole("button", { name: "Next day" }));
    await within(panel).findByRole("heading", { level: 2, name: "Wed 11 Nov" });
    expect(
      within(panel).getByRole("button", { name: "Next day" }),
    ).toBeDisabled();
  });

  it("saves the day being left when it moves to another day", async () => {
    const panel = await openPanel();

    fireEvent.click(plus("Coffee"));
    fireEvent.click(
      within(panel).getByRole("button", { name: "Previous day" }),
    );
    await within(panel).findByRole("heading", { level: 2, name: "Tue 10 Nov" });
    await waitFor(() => {
      expect(plus("Water")).toBeInTheDocument();
    });
    fireEvent.click(plus("Water"));

    await waitFor(() => {
      expect(api.day(TODAY).totals.coffeeCups).toBe(1);
      expect(api.day(YESTERDAY).totals.volumeMlByType.water).toBe(250);
    });
    expect(api.day(YESTERDAY).totals.coffeeCups).toBe(0);
  });

  it("closes with Escape and returns focus to Log day", async () => {
    renderToday();
    await findDayList();
    const trigger = screen.getByRole("button", { name: "Log day" });
    trigger.focus();
    fireEvent.click(trigger);

    fireEvent.keyDown(document.activeElement as HTMLElement, { key: "Escape" });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it("closes on a click outside and saves what was pending", async () => {
    await openPanel();
    fireEvent.click(plus("Coffee"));

    fireEvent.click(screen.getByTestId("panel-backdrop"));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await waitFor(() => {
      expect(api.day(TODAY).totals.coffeeCups).toBe(1);
    });
  });

  it("returns focus to the card it was opened from", async () => {
    renderToday();
    await findDayList();
    const trigger = screen.getByRole("button", { name: "Log mood and energy" });
    trigger.focus();
    fireEvent.click(trigger);

    expect(score("Mood", "1")).toHaveFocus();
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: "Escape" });

    expect(
      screen.getByRole("button", { name: "Log mood and energy" }),
    ).toHaveFocus();
  });

  it("closes with Done once pending changes are saved", async () => {
    const panel = await openPanel();
    expect(
      within(panel).getByText("Changes save automatically"),
    ).toBeInTheDocument();
    fireEvent.click(plus("Coffee"));

    fireEvent.click(within(panel).getByRole("button", { name: "Done" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await waitFor(() => {
      expect(api.day(TODAY).totals.coffeeCups).toBe(1);
    });
    expect(api.requestsTo("PUT", TODAY_PATH)).toHaveLength(1);
  });

  it("shows the save status as a dot beside its text", async () => {
    const panel = await openPanel();
    fireEvent.click(plus("Coffee"));
    const saved = await within(panel).findByText("Saved");
    expect(saved.parentElement).toHaveAttribute("data-indicator", "dot");
  });
});

describe("the body card", () => {
  it("names the last earlier weigh-in and the difference from it", async () => {
    api.setDay("2026-11-09", { weightKg: 101.2 });
    await openPanel();
    const body = screen.getByRole("region", { name: "Body" });

    await waitFor(() => {
      expect(body.querySelector('[data-part="card-header"]')).toHaveTextContent(
        "Last weigh-in Mon · 101.2 kg",
      );
    });
    expect(body).not.toHaveTextContent("since");

    type(screen.getByRole("textbox", { name: "Weight" }), "101");
    expect(body).toHaveTextContent("−0.2 kg since Mon");
  });

  it("says when there is no earlier weigh-in", async () => {
    await openPanel();
    expect(
      screen
        .getByRole("region", { name: "Body" })
        .querySelector('[data-part="card-header"]'),
    ).toHaveTextContent("No earlier weigh-in");
  });
});
