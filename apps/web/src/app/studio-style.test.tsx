import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FakeApi } from "../../test/fake-api";
import { leftoverEnglishIn } from "../../test/leftover-english";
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
import { DRINKS_TABS } from "../features/areas/studio/tabs/drinks-tabs";
import { SLEEP_TABS } from "../features/areas/studio/sleep/sleep-tabs";

let api: FakeApi;

const studioWindow = (): HTMLElement | null =>
  document.querySelector('[data-style="studio"]');

async function settled(): Promise<HTMLElement> {
  const main = await screen.findByRole("main");
  await vi.waitFor(() => {
    expect(main).not.toHaveTextContent(/Loading…|Chargement/);
    expect(within(main).getAllByRole("heading").length).toBeGreaterThan(0);
  });
  return main;
}

const withoutIds = (html: string): string =>
  html.replace(/_r_[a-z0-9]+_/g, "id").replace(/ data-entrance="[a-z]+"/g, "");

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

describe("the pages Studio does not redesign", () => {
  it("keep the header of the day on / and put the Studio Today under it, without a window", async () => {
    const header = (): string =>
      withoutIds(
        screen.getByRole("main").querySelector("header")?.outerHTML ?? "",
      );
    renderStyled(api, "/", { styleId: "atlas" });
    await settled();
    await screen.findByRole("button", { name: "Log day" });
    const atlas = header();
    cleanup();

    renderStyled(api, "/", { styleId: "studio" });
    await settled();
    expect(studioWindow()).toBeNull();
    await screen.findByRole("region", { name: "Greeting" });
    expect(header()).toBe(atlas);
    expect(document.querySelector('[data-style="atlas"]')).toBeNull();
    expect(
      document.querySelector('[data-style="studio-today"]'),
    ).not.toBeNull();
  });

  it.each(["/statistics/insights", "/areas/gym", "/routines"])(
    "show %s exactly as Atlas does",
    async (path) => {
      renderStyled(api, path, { styleId: "atlas" });
      await settled();
      await vi.waitFor(() => {
        expect(
          screen.getByRole("main").querySelector('[aria-busy="true"]'),
        ).toBe(null);
      });
      const stable = async (): Promise<string> => {
        let before = "";
        await vi.waitFor(
          () => {
            const now = withoutIds(screen.getByRole("main").innerHTML);
            const same = now === before;
            before = now;
            expect(same).toBe(true);
          },
          { interval: 80 },
        );
        return before;
      };
      const atlas = await stable();
      cleanup();

      renderStyled(api, path, { styleId: "studio" });
      await settled();
      expect(studioWindow()).toBeNull();
      await vi.waitFor(() => {
        expect(withoutIds(screen.getByRole("main").innerHTML)).toBe(atlas);
      });
    },
  );

  it.each([
    "/",
    "/areas/body",
    "/routines",
    "/statistics/insights",
    "/settings",
  ])("keep the sidebar of Atlas on %s", async (path) => {
    const sidebar = (): string =>
      withoutIds(screen.getByRole("navigation", { name: "Main" }).outerHTML);
    renderStyled(api, path, { styleId: "atlas" });
    await settled();
    await screen.findByRole("button", { name: "Edit My calendar" });
    const atlas = sidebar();
    cleanup();

    renderStyled(api, path, { styleId: "studio" });
    await settled();
    await vi.waitFor(() => {
      expect(sidebar()).toBe(atlas);
    });
  });

  it.each([
    ["atlas", null],
    ["studio", "true"],
  ] as const)(
    "have in %s a band across the sidebar: %s",
    async (styleId, band) => {
      for (const path of ["/", "/areas/drinks"]) {
        renderStyled(api, path, { styleId });
        const main = await settled();
        expect(
          main.closest("[data-layout]")?.getAttribute("data-band") ?? null,
        ).toBe(band);
        cleanup();
      }
    },
  );

  it.each([
    ["atlas", null],
    ["studio", "hidden"],
  ] as const)(
    "leave in %s the scrollbar of the sidebar: %s",
    async (styleId, scrollbar) => {
      for (const width of [WIDE_VIEWPORT_WIDTH, NARROW_VIEWPORT_WIDTH]) {
        setViewportWidth(width);
        renderStyled(api, "/areas/drinks", { styleId });
        const main = await settled();
        expect(
          main
            .closest("[data-layout]")
            ?.getAttribute("data-sidebar-scrollbar") ?? null,
        ).toBe(scrollbar);
        cleanup();
      }
    },
  );

  it("keep the logo and the top bar of Atlas on Drinks", async () => {
    const frame = (): string[] =>
      [
        screen.getByRole("link", { name: "LifeOS" }),
        screen.getAllByRole("banner")[0] ?? document.body,
      ].map((part) => withoutIds(part.outerHTML));
    renderStyled(api, "/areas/drinks", { styleId: "atlas" });
    await settled();
    await screen.findByRole("button", { name: /^Account/ });
    const atlas = frame();
    cleanup();

    renderStyled(api, "/areas/drinks", { styleId: "studio" });
    await settled();
    await vi.waitFor(() => {
      expect(frame()).toEqual(atlas);
    });
    expect(studioWindow()).not.toBeNull();
  });
});

describe.each(["en", "fr"] as const)("the Studio pages in %s", (language) => {
  const VIEWS = [
    ...DRINKS_TABS.map((view) => ["drinks", view] as const),
    ...SLEEP_TABS.map((view) => ["sleep", view] as const),
  ];

  it.each(VIEWS)("have no note under a chart on %s, %s", async (area, view) => {
    for (const width of [WIDE_VIEWPORT_WIDTH, NARROW_VIEWPORT_WIDTH]) {
      setViewportWidth(width);
      renderStyled(api, `/areas/${area}?view=${view}`, {
        styleId: "studio",
        language,
      });
      const main = await settled();

      for (const chart of main.querySelectorAll("figure")) {
        const drawing = chart.lastElementChild;
        expect(chart.children).toHaveLength(3);
        expect(chart.firstElementChild?.tagName).toBe("FIGCAPTION");
        expect(drawing?.querySelectorAll("p:not([aria-hidden])")).toHaveLength(
          0,
        );
        expect(chart.nextElementSibling?.tagName).not.toBe("P");
      }
      expect(main).not.toHaveTextContent(/Each bar runs|Chaque barre va/);
      cleanup();
    }
  });

  it.each(VIEWS)(
    "have no sentence of the day on %s, %s",
    async (area, view) => {
      renderStyled(api, `/areas/${area}?view=${view}`, {
        styleId: "studio",
        language,
      });
      const main = await settled();

      expect(main.querySelectorAll('[data-part="sentence"]')).toHaveLength(0);
    },
  );
});

describe("Studio in French", () => {
  const FRENCH = "une phrase déjà écrite en français";

  beforeEach(() => {
    for (const area of ["drinks", "sleep"] as const) {
      api.insights[area] = (api.insights[area] ?? []).map((chart) => ({
        ...chart,
        insight:
          chart.insight === null
            ? null
            : {
                ...chart.insight,
                text: FRENCH,
                parts: [{ text: FRENCH, figure: false }],
              },
      }));
    }
  });

  it.each([
    ...DRINKS_TABS.map((view) => ["drinks", view] as const),
    ...SLEEP_TABS.map((view) => ["sleep", view] as const),
  ])("leaves no English on %s, %s", async (area, view) => {
    for (const width of [WIDE_VIEWPORT_WIDTH, NARROW_VIEWPORT_WIDTH]) {
      setViewportWidth(width);
      renderStyled(api, `/areas/${area}?view=${view}`, {
        styleId: "studio",
        language: "fr",
      });
      const main = await settled();
      expect(studioWindow()?.closest("[lang]")).toBe(document.documentElement);
      expect(leftoverEnglishIn(main)).toEqual([]);
      expect(
        screen.queryByRole("navigation", {
          name: /^Pages de (Boissons|Sommeil)$/,
        }),
      ).toBeNull();
      cleanup();
    }
    expect(
      api.requestsTo("GET", `/api/insights/${area}`).at(-1)?.query,
    ).toContain("language=fr");
  });

  it("leaves the Atlas pages in English, with their English sentences", async () => {
    renderStyled(api, "/areas/drinks", { styleId: "atlas", language: "fr" });
    const main = await settled();

    expect(
      within(main)
        .getByRole("heading", { level: 1, name: "Drinks" })
        .closest("[lang]"),
    ).toHaveAttribute("lang", "en");
    await vi.waitFor(() => {
      expect(
        api.requestsTo("GET", "/api/insights/drinks").at(-1)?.query,
      ).toContain("language=en");
    });
  });
});
