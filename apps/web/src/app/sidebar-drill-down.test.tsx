import {
  act,
  cleanup,
  fireEvent,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FakeApi } from "../../test/fake-api";
import {
  fillDrinks,
  fillSleep,
  renderStyled,
  STUDIO_TODAY,
} from "../../test/studio-fixtures";
import {
  NARROW_VIEWPORT_WIDTH,
  setViewportWidth,
  WIDE_VIEWPORT_WIDTH,
} from "../../test/viewport";

vi.mock("../features/areas/studio/StudioDrinks", async () => {
  const { PageWithSubPages } = await import("../../test/page-with-sub-pages");
  return { StudioDrinks: PageWithSubPages };
});

let api: FakeApi;

const sidebar = (): HTMLElement =>
  screen.getByRole("navigation", { name: "Main" });

const pages = (area = "Drinks"): HTMLElement | null =>
  screen.queryByRole("navigation", { name: `${area} pages` });

const inMenu = (name: string): HTMLElement =>
  within(sidebar()).getByRole("link", { name });

const inMenuIfShown = (name: string): HTMLElement | null =>
  within(sidebar()).queryByRole("link", { name });

const button = (name: string): HTMLElement =>
  within(sidebar()).getByRole("button", { name });

const arrows = (): readonly (string | undefined)[] =>
  [
    ...sidebar().querySelectorAll<HTMLElement>('[data-part="leads-to-pages"]'),
  ].map((arrow) => arrow.closest("a")?.textContent);

const slide = (): string | undefined => sidebar().dataset["slide"];

function press(element: HTMLElement): void {
  act(() => {
    element.focus();
  });
  fireEvent.click(element);
}

function endAnimationOf(element: HTMLElement): void {
  fireEvent(element, new Event("webkitAnimationEnd", { bubbles: true }));
}

async function openStudio(path: string) {
  const router = renderStyled(api, path, { styleId: "studio" });
  await screen.findByRole("main");
  return router;
}

async function openDrinks(path = "/areas/drinks") {
  const router = await openStudio(path);
  await vi.waitFor(() => {
    expect(pages()).toHaveTextContent(/Energy 1,290.*Water 1 L/);
  });
  return router;
}

beforeEach(() => {
  vi.useFakeTimers({
    toFake: ["Date"],
    now: new Date("2026-11-18T12:00:00+01:00"),
  });
  api = new FakeApi(STUDIO_TODAY);
  fillDrinks(api);
  fillSleep(api);
  api.install();
  window.localStorage.clear();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  setViewportWidth(WIDE_VIEWPORT_WIDTH);
});

describe("the sidebar of a page that publishes sub-pages", () => {
  it("slides from the main menu to the pages of the area, with the focus on the way back", async () => {
    await openStudio("/");
    expect(arrows()).toEqual([]);

    press(inMenu("Drinks"));
    await vi.waitFor(() => {
      expect(pages()).toBeVisible();
    });

    expect(slide()).toBe("forward");
    expect(inMenuIfShown("Today")).toBeNull();
    expect(inMenu("LifeOS")).toBeVisible();
    expect(button("Back to the main menu")).toHaveTextContent("Main menu");
    expect(button("Back to the main menu")).toHaveFocus();
    expect(
      within(pages() ?? document.body)
        .getAllByRole("link", { current: "page" })
        .map((link) => link.textContent),
    ).toEqual(["Overview"]);
  });

  it("is in place at once when the page is opened by its address, and leaves the focus alone", async () => {
    await openDrinks();

    expect(slide()).toBeUndefined();
    expect(document.body).toHaveFocus();
  });

  it("orders the way back, the area menu, then every page", async () => {
    await openDrinks();
    const panel = sidebar().querySelector('[data-part="page-navigation"]');

    expect(
      [...(panel?.querySelectorAll("button, a") ?? [])].map(
        (control) => control.getAttribute("aria-label") ?? control.textContent,
      ),
    ).toEqual([
      "Back to the main menu",
      "Drinks: go to another area",
      "Overview",
      "Alcohol, this month",
      "Drinks 6",
      "Alcohol-free days 14",
      "Energy 1,290",
      "Other drinks, today",
      "Water 1 L",
      "Coffee 1",
      "Soda 0 cl",
      "Body, this month",
      "Weight +0.2 kg",
    ]);
  });

  it("folds a section and unfolds it", async () => {
    await openDrinks();
    const heading = button("Alcohol, this month");

    expect(heading).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(heading);
    expect(heading).toHaveAttribute("aria-expanded", "false");
    expect(inMenuIfShown("Energy 1,290")).toBeNull();
    fireEvent.click(heading);
    expect(inMenu("Energy 1,290")).toBeVisible();
  });

  it("leaves a click with a modifier to the browser", async () => {
    const router = await openDrinks();
    fireEvent.click(inMenu("Water 1 L"), { ctrlKey: true });

    expect(router.state.location.search).toBe("");
  });
});

describe("the main menu over an open page", () => {
  it("comes back with the opposite slide, keeps the page and marks its item with an arrow", async () => {
    const router = await openDrinks("/areas/drinks?view=water");

    press(button("Back to the main menu"));

    expect(slide()).toBe("back");
    expect(pages()).toBeNull();
    expect(inMenu("Today")).toBeVisible();
    expect(inMenu("Drinks")).toHaveAttribute("aria-current", "page");
    expect(inMenu("Drinks")).toHaveFocus();
    expect(arrows()).toEqual(["Drinks"]);
    expect(
      screen.getByRole("heading", { level: 1, name: "Water" }),
    ).toBeVisible();
    expect(router.state.location.search).toBe("?view=water");
  });

  it.each([
    ["the item", () => inMenu("Drinks")],
    [
      "its arrow",
      () =>
        sidebar().querySelector<HTMLElement>('[data-part="leads-to-pages"]') ??
        document.body,
    ],
  ])("slides to the pages again from %s, on the same page", async (_, find) => {
    const router = await openDrinks("/areas/drinks?view=water");
    press(button("Back to the main menu"));

    fireEvent.click(find());

    expect(slide()).toBe("forward");
    expect(pages()).toBeVisible();
    expect(button("Back to the main menu")).toHaveFocus();
    expect(router.state.location.search).toBe("?view=water");
  });

  it("stays while the page moves to another of its pages", async () => {
    await openDrinks();
    press(button("Back to the main menu"));

    fireEvent.click(screen.getByRole("button", { name: "Next page: Drinks" }));
    await screen.findByRole("button", { name: "Previous page: Overview" });
    expect(pages()).toBeNull();
  });

  it("leaves the page as before, and the next visit slides to the pages again", async () => {
    await openDrinks();
    press(button("Back to the main menu"));

    press(inMenu("Today"));
    await vi.waitFor(() => {
      expect(inMenu("Today")).toHaveAttribute("aria-current", "page");
    });
    expect(arrows()).toEqual([]);
    expect(sidebar().querySelector('[data-part="page-navigation"]')).toBeNull();

    press(inMenu("Drinks"));
    await vi.waitFor(() => {
      expect(pages()).toBeVisible();
    });
  });

  it("forgets the slide once it has ended", async () => {
    await openDrinks();
    press(button("Back to the main menu"));
    const menu = inMenu("Today").closest<HTMLElement>("nav > div");

    endAnimationOf(inMenu("Today"));
    expect(slide()).toBe("back");
    endAnimationOf(menu ?? document.body);
    expect(slide()).toBeUndefined();
  });
});

describe("the area menu", () => {
  const trigger = () => button("Drinks: go to another area");

  it("lists the other areas, and closes on Escape with the focus on the title", async () => {
    await openDrinks();

    press(trigger());
    const menu = screen.getByRole("menu", { name: "Other areas" });
    expect(
      within(menu)
        .getAllByRole("menuitem")
        .map((item) => item.textContent),
    ).toEqual([
      "Body",
      "Sleep",
      "Activity",
      "Heart",
      "Social",
      "Learning",
      "Gym",
    ]);
    expect(within(menu).getByRole("menuitem", { name: "Body" })).toHaveFocus();

    fireEvent.keyDown(document.activeElement ?? menu, { key: "Escape" });
    expect(screen.queryByRole("menu")).toBeNull();
    expect(trigger()).toHaveFocus();
    expect(pages()).toBeVisible();
  });

  it("jumps to Sleep, whose sections are tabs, back on the main menu", async () => {
    const router = await openDrinks();
    press(trigger());
    fireEvent.click(screen.getByRole("menuitem", { name: "Sleep" }));

    await vi.waitFor(() => {
      expect(inMenu("Sleep")).toHaveAttribute("aria-current", "page");
    });
    expect(router.state.location.pathname).toBe("/areas/sleep");
    expect(pages("Sleep")).toBeNull();
    expect(slide()).toBe("back");
    expect(
      await screen.findByRole("tablist", { name: "Sleep sections" }),
    ).toBeVisible();
  });

  it("jumps to an area without pages, back on the main menu", async () => {
    await openDrinks();
    press(trigger());
    fireEvent.click(screen.getByRole("menuitem", { name: "Body" }));

    await vi.waitFor(() => {
      expect(inMenu("Body")).toHaveAttribute("aria-current", "page");
    });
    expect(slide()).toBe("back");
    expect(inMenu("Body")).toHaveFocus();
    expect(arrows()).toEqual([]);
  });
});

describe("the sidebar everywhere else", () => {
  it("stays the main menu in Atlas and on the phone", async () => {
    renderStyled(api, "/areas/drinks", { styleId: "atlas" });
    expect(await screen.findByRole("link", { name: "Today" })).toBeVisible();
    expect(pages()).toBeNull();
    expect(arrows()).toEqual([]);
    cleanup();

    setViewportWidth(NARROW_VIEWPORT_WIDTH);
    await openStudio("/areas/drinks");
    await screen.findByRole("heading", { level: 1, name: "Overview" });
    fireEvent.click(screen.getByRole("button", { name: "Open navigation" }));
    expect(inMenu("Today")).toBeVisible();
    expect(pages()).toBeNull();
    expect(arrows()).toEqual([]);
  });
});
