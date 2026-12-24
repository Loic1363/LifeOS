import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FakeApi } from "../../test/fake-api";
import {
  fillDrinks,
  fillSleep,
  renderStyled,
  STUDIO_TODAY,
} from "../../test/studio-fixtures";
import { setViewportWidth, WIDE_VIEWPORT_WIDTH } from "../../test/viewport";

let api: FakeApi;

const layoutChoice = (name = "Drinks layout"): HTMLElement =>
  screen.getByRole("radiogroup", { name });

const withoutIds = (html: string): string =>
  html.replace(/_r_[a-z0-9]+_/g, "id").replace(/ data-entrance="[a-z]+"/g, "");

async function stableMain(): Promise<string> {
  const main = await screen.findByRole("main");
  let before = "";
  await vi.waitFor(
    () => {
      expect(main).not.toHaveTextContent("Loading…");
      expect(within(main).getAllByRole("heading").length).toBeGreaterThan(0);
      const now = withoutIds(main.innerHTML);
      const same = now === before;
      before = now;
      expect(same).toBe(true);
    },
    { interval: 80, timeout: 3000 },
  );
  return before;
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
  setViewportWidth(WIDE_VIEWPORT_WIDTH);
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("the layout of Drinks in Settings", () => {
  it("is offered under Appearance with the Studio style, on the tabs at first", async () => {
    expect(new FakeApi(STUDIO_TODAY).drinksLayout).toBe("tabs");
    renderStyled(api, "/settings", {
      styleId: "studio",
      drinksLayout: "tabs",
    });

    const appearance = await screen.findByRole("region", {
      name: "Appearance",
    });
    await vi.waitFor(() => {
      expect(appearance).toContainElement(layoutChoice());
    });
    expect(
      within(layoutChoice())
        .getAllByRole("radio")
        .map((option) => [
          option.textContent,
          option.getAttribute("aria-checked"),
        ]),
    ).toEqual([
      ["Tabs", "true"],
      ["Sidebar", "false"],
    ]);
  });

  it("is not offered with another style", async () => {
    renderStyled(api, "/settings", { styleId: "atlas" });
    await screen.findByRole("region", { name: "Appearance" });

    expect(
      screen.queryByRole("radiogroup", { name: "Drinks layout" }),
    ).toBeNull();
  });

  it("is saved, read back after a reload, and followed by Drinks", async () => {
    renderStyled(api, "/settings", {
      styleId: "studio",
      drinksLayout: "tabs",
    });
    await screen.findByRole("radiogroup", { name: "Drinks layout" });
    fireEvent.click(
      within(layoutChoice()).getByRole("radio", { name: "Sidebar" }),
    );
    await vi.waitFor(() => {
      expect(api.drinksLayout).toBe("sidebar");
    });
    expect(api.requestsTo("PUT", "/api/settings").at(-1)?.body).toEqual({
      drinksLayout: "sidebar",
    });
    cleanup();

    renderStyled(api, "/settings", {
      styleId: "studio",
      drinksLayout: api.drinksLayout,
    });
    await vi.waitFor(() => {
      expect(
        within(layoutChoice()).getByRole("radio", { name: "Sidebar" }),
      ).toHaveAttribute("aria-checked", "true");
    });
    cleanup();

    renderStyled(api, "/areas/drinks", {
      styleId: "studio",
      drinksLayout: api.drinksLayout,
    });
    expect(
      await screen.findByRole("navigation", { name: "Drinks pages" }),
    ).toBeVisible();
  });

  it("is put back when it cannot be saved", async () => {
    renderStyled(api, "/settings", {
      styleId: "studio",
      drinksLayout: "tabs",
    });
    await screen.findByRole("radiogroup", { name: "Drinks layout" });
    api.settingsSaveFails = true;
    const warning = vi.spyOn(console, "warn").mockReturnValue(undefined);
    fireEvent.click(
      within(layoutChoice()).getByRole("radio", { name: "Sidebar" }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Couldn't save the Drinks layout. It was put back.",
    );
    expect(
      within(layoutChoice()).getByRole("radio", { name: "Tabs" }),
    ).toHaveAttribute("aria-checked", "true");
    expect(api.drinksLayout).toBe("tabs");
    warning.mockRestore();
  });

  it("speaks French", async () => {
    renderStyled(api, "/settings", {
      styleId: "studio",
      language: "fr",
      drinksLayout: "sidebar",
    });

    const choice = await screen.findByRole("radiogroup", {
      name: "Disposition de Boissons",
    });
    expect(
      within(choice)
        .getAllByRole("radio")
        .map((option) => option.textContent),
    ).toEqual(["Onglets", "Barre latérale"]);
  });
});

describe("the layout of Drinks", () => {
  it.each([
    ["atlas", "/areas/drinks"],
    ["atlas", "/areas/sleep"],
    ["studio", "/areas/sleep"],
    ["studio", "/areas/sleep?view=all-nights"],
  ] as const)("changes nothing in %s on %s", async (styleId, path) => {
    setViewportWidth(WIDE_VIEWPORT_WIDTH, { reducedMotion: true });
    renderStyled(api, path, { styleId, drinksLayout: "tabs" });
    const inTabs = await stableMain();
    cleanup();
    renderStyled(api, path, { styleId, drinksLayout: "sidebar" });

    expect(await stableMain()).toBe(inTabs);
  });

  it("never shows the tabs and the pages of the sidebar together", async () => {
    for (const drinksLayout of ["tabs", "sidebar"] as const) {
      renderStyled(api, "/areas/drinks", { styleId: "studio", drinksLayout });
      await stableMain();
      const tabs = screen.queryAllByRole("tablist").length;
      const pages = screen.queryAllByRole("navigation", {
        name: "Drinks pages",
      }).length;
      expect([tabs, pages]).toEqual(drinksLayout === "tabs" ? [1, 0] : [0, 1]);
      cleanup();
    }
  });

  it("falls back on the tabs when the settings cannot be read", async () => {
    const answer = globalThis.fetch;
    vi.stubGlobal(
      "fetch",
      (...request: Parameters<typeof fetch>): Promise<Response> => {
        const [asked] = request;
        const path = asked instanceof Request ? asked.url : String(asked);
        return path.includes("/api/settings")
          ? Promise.resolve(
              Response.json(
                {
                  error: {
                    code: "internal_error",
                    message: "Failed",
                    issues: [],
                  },
                },
                { status: 500 },
              ),
            )
          : answer(...request);
      },
    );
    renderStyled(api, "/areas/drinks", { styleId: "studio" });

    expect(await screen.findByRole("tablist")).toBeVisible();
  });
});
