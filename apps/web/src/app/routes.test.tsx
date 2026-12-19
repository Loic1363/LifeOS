import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CHARACTER } from "../../test/character-fixtures";
import { ACHIEVEMENTS, COINS } from "../../test/reward-fixtures";
import { FakeApi } from "../../test/fake-api";
import { garminRun } from "../../test/fake-garmin-api";
import { NARROW_VIEWPORT_WIDTH, setViewportWidth } from "../../test/viewport";
import { AppProviders } from "../../test/app-providers";
import { createDataClient } from "../data";
import { areaNames, defaultTheme, toCustomProperties } from "../style";
import { AppLayout } from "./AppLayout";
import { RouteError } from "./RouteError";
import { gymPlan, vacuumPlan } from "../features/plans/plan-samples";
import { GUIDE_SECTIONS } from "../features/style-guide/guide-sections";
import guideStyles from "../features/style-guide/style-guide.module.css?raw";
import { appRoutes } from "./routes";

const AREA_LABELS = [
  "Body",
  "Sleep",
  "Activity",
  "Heart",
  "Drinks",
  "Social",
  "Learning",
  "Gym",
];

const TODAY = "2026-11-11";

const EVERY_GUIDE_SECTION_TIMEOUT_MILLISECONDS = 15_000;

let api: FakeApi;

function renderAt(path: string): ReturnType<typeof createMemoryRouter> {
  const router = createMemoryRouter(appRoutes, { initialEntries: [path] });
  render(
    <AppProviders client={createDataClient({ retries: 0 })}>
      <RouterProvider router={router} />
    </AppProviders>,
  );
  return router;
}

beforeEach(() => {
  api = new FakeApi(TODAY);
  api.install();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('route "/"', () => {
  it("renders the Today view inside the shell", async () => {
    renderAt("/");
    expect(
      await within(screen.getByRole("main")).findByRole("heading", {
        level: 1,
        name: "Wed 11 Nov",
      }),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole("main")).getByRole("button", { name: "Log day" }),
    ).toBeInTheDocument();
    expect(screen.getByText("LifeOS")).toBeInTheDocument();
    expect(
      screen.getByRole("searchbox", { name: "Search" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Account: Loïc" }),
    ).toBeInTheDocument();
  });

  it('lists the eight areas as links and "Add area" under "Areas"', () => {
    renderAt("/");
    const areas = screen.getByRole("region", { name: "Areas" });
    expect(
      within(areas)
        .getAllByRole("link")
        .map((row) => [row.textContent, row.getAttribute("href")]),
    ).toEqual(
      AREA_LABELS.map((label) => [label, `/areas/${label.toLowerCase()}`]),
    );
    expect(
      within(areas).getByRole("button", { name: "Add area" }),
    ).toBeInTheDocument();
    for (const row of within(areas).getAllByRole("link")) {
      expect(row).not.toHaveAttribute("aria-current");
    }
  });

  it('shows "Today" above "Areas", active on "/"', () => {
    renderAt("/");
    const navigation = screen.getByRole("navigation", { name: "Main" });
    const links = within(navigation).getAllByRole("link");
    const today = within(navigation).getByRole("link", { name: "Today" });
    expect(today).toHaveAttribute("href", "/");
    expect(today).toHaveAttribute("aria-current", "page");
    expect(links.indexOf(today)).toBeLessThan(
      links.indexOf(within(navigation).getByRole("link", { name: "Body" })),
    );
    expect(
      today.compareDocumentPosition(
        within(navigation).getByRole("heading", { name: "Areas" }),
      ) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("goes from the gym week and from the run of the day to their area page", async () => {
    api.garmin.addActivity(garminRun(1, TODAY, 5000));
    const router = renderAt("/");

    fireEvent.click(await screen.findByRole("button", { name: "Open Gym" }));
    expect(router.state.location.pathname).toBe("/areas/gym");

    await router.navigate("/");
    fireEvent.click(
      await screen.findByRole("button", { name: "Open Activity" }),
    );
    expect(router.state.location.pathname).toBe("/areas/activity");
  });

  it("goes from Edit last drink on the Drinks page to Today, on the day of that drink, with the panel open on its time", async () => {
    api.setDay("2026-11-09", {
      drinks: [{ type: "beer", quantity: 2 }],
      drinkTimes: { beer: ["2026-11-09T19:39:00.000Z"] },
    });
    const router = renderAt("/areas/drinks");

    fireEvent.click(
      await screen.findByRole("button", { name: "Edit last drink" }),
    );

    expect(router.state.location.pathname).toBe("/");
    const panel = await screen.findByRole("dialog", { name: "Log day" });
    expect(
      await within(panel).findByRole("heading", { name: "Mon 9 Nov" }),
    ).toBeInTheDocument();
    const field = await within(panel).findByRole("textbox", {
      name: "Last drink at",
    });
    expect(field).toHaveValue("20:39");
    expect(field).toHaveFocus();
    await waitFor(() => {
      expect(router.state.location.state).toBeNull();
    });
    expect(
      within(panel).getByRole("textbox", { name: "Last drink at" }),
    ).toBeInTheDocument();
  });

  it("links the brand to Today", () => {
    renderAt("/style-guide");
    fireEvent.click(screen.getByRole("link", { name: "LifeOS" }));
    expect(screen.getByRole("link", { name: "Today" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it('opens the Settings page from "Settings" and marks it as the current page', async () => {
    const router = renderAt("/");
    fireEvent.click(screen.getByRole("link", { name: "Settings" }));
    expect(
      await screen.findByRole("heading", { level: 1, name: "Settings" }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/settings");
    expect(screen.getByRole("link", { name: "Settings" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it('lists "Style guide" and "Settings" under "Others", neither active', () => {
    renderAt("/");
    const others = screen.getByRole("region", { name: "Others" });
    for (const name of ["Style guide", "Settings"]) {
      expect(within(others).getByRole("link", { name })).not.toHaveAttribute(
        "aria-current",
      );
    }
    expect(
      within(others).queryByRole("button", { name: "Settings" }),
    ).toBeNull();
  });

  it("opens the style guide from the sidebar", () => {
    renderAt("/");
    fireEvent.click(screen.getByRole("link", { name: "Style guide" }));
    expect(
      screen.getByRole("heading", { level: 1, name: "Style guide" }),
    ).toBeInTheDocument();
  });
});

describe('route "/style-guide"', () => {
  it("renders the style guide inside the shell", () => {
    renderAt("/style-guide");
    expect(
      within(screen.getByRole("main")).getByRole("heading", {
        level: 1,
        name: "Style guide",
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole("banner")).toBeInTheDocument();
  });

  it('marks "Style guide" as the current page', () => {
    renderAt("/style-guide");
    expect(screen.getByRole("link", { name: "Style guide" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("opens on the first section and keeps the theme shown in the address", () => {
    const router = renderAt("/style-guide?theme=default-dark");
    expect(router.state.location.pathname).toBe("/style-guide/colors");
    expect(router.state.location.search).toBe("?theme=default-dark");
    expect(screen.getByRole("link", { name: "Colors" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("opens the first section for a section it does not know", () => {
    const router = renderAt("/style-guide/wallpapers");
    expect(router.state.location.pathname).toBe("/style-guide/colors");
  });

  it("shows the colors at /style-guide/colors", () => {
    const router = renderAt("/style-guide/colors");
    expect(router.state.location.pathname).toBe("/style-guide/colors");
    expect(screen.getByRole("link", { name: "Colors" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: "Colors" })).toHaveAttribute(
      "href",
      "/style-guide/colors",
    );
  });

  describe("a section chosen from the list", () => {
    const scrollIntoView = vi.fn();

    function sectionTopAt(top: number): void {
      vi.spyOn(
        HTMLElement.prototype,
        "getBoundingClientRect",
      ).mockImplementation(function boxOf(this: HTMLElement): DOMRect {
        const y = this.dataset["testid"] === "guide-panes" ? top : 0;
        return {
          x: 0,
          y,
          top: y,
          left: 0,
          right: 0,
          bottom: y,
          width: 0,
          height: 0,
          toJSON: () => ({}),
        };
      });
    }

    const menuLink = (name: string): HTMLElement =>
      within(
        screen.getByRole("navigation", { name: "Style guide sections" }),
      ).getByRole("link", { name });

    beforeEach(() => {
      scrollIntoView.mockReset();
      Element.prototype.scrollIntoView = scrollIntoView;
    });

    afterEach(() => {
      vi.restoreAllMocks();
    });

    it("opens at its top when the page was scrolled past the top of the section", () => {
      sectionTopAt(-2000);
      const router = renderAt("/style-guide/charts-and-insights");

      fireEvent.click(menuLink("Colors"));

      expect(router.state.location.pathname).toBe("/style-guide/colors");
      expect(scrollIntoView).toHaveBeenCalledOnce();
      expect(scrollIntoView).toHaveBeenCalledWith({ block: "start" });
      expect(scrollIntoView.mock.contexts[0]).toBe(
        screen.getByTestId("guide-panes"),
      );
    });

    it("leaves the page where it is when the top of the section is in view", () => {
      sectionTopAt(216);
      const router = renderAt("/style-guide/charts-and-insights");

      fireEvent.click(menuLink("Colors"));

      expect(router.state.location.pathname).toBe("/style-guide/colors");
      expect(scrollIntoView).not.toHaveBeenCalled();
    });

    it("brings the section shown back to its top when it is chosen again", () => {
      sectionTopAt(-2000);
      renderAt("/style-guide/charts-and-insights");

      fireEvent.click(menuLink("Charts and insights"));

      expect(scrollIntoView).toHaveBeenCalledOnce();
    });

    it("does not move the page on a section reached otherwise, such as Back", async () => {
      sectionTopAt(-2000);
      const router = renderAt("/style-guide/charts-and-insights");
      fireEvent.click(menuLink("Colors"));
      scrollIntoView.mockClear();

      await router.navigate(-1);

      await waitFor(() => {
        expect(router.state.location.pathname).toBe(
          "/style-guide/charts-and-insights",
        );
      });
      expect(scrollIntoView).not.toHaveBeenCalled();
    });

    it("keeps a click with a modifier for the browser", () => {
      sectionTopAt(-2000);
      const router = renderAt("/style-guide/charts-and-insights");
      const leaveToTheBrowser = (event: Event): void => {
        event.preventDefault();
      };
      window.addEventListener("click", leaveToTheBrowser);

      fireEvent.click(menuLink("Colors"), { ctrlKey: true });
      window.removeEventListener("click", leaveToTheBrowser);

      expect(router.state.location.pathname).toBe(
        "/style-guide/charts-and-insights",
      );
      expect(scrollIntoView).not.toHaveBeenCalled();
    });

    it("stops the section one gutter below the top bar", () => {
      expect(guideStyles).toMatch(
        /\.panes \{[^}]*scroll-margin-top: var\(--sticky-top\);/,
      );
    });
  });

  it("sends the former address /style-guide/colours to /style-guide/colors, keeping the themes shown", () => {
    const router = renderAt(
      "/style-guide/colours?theme=default-dark&compare=default",
    );
    expect(router.state.location.pathname).toBe("/style-guide/colors");
    expect(router.state.location.search).toBe(
      "?theme=default-dark&compare=default",
    );
    expect(router.state.historyAction).toBe("REPLACE");
    expect(screen.getByRole("link", { name: "Colors" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("sends the former address /style-guide/plans to /style-guide/routines", () => {
    const router = renderAt("/style-guide/plans?theme=default-dark");

    expect(router.state.location.pathname).toBe("/style-guide/routines");
    expect(router.state.location.search).toBe("?theme=default-dark");
    expect(
      within(
        screen.getByRole("navigation", { name: "Style guide sections" }),
      ).getByRole("link", { name: "Routines" }),
    ).toHaveAttribute("aria-current", "page");
  });

  it(
    "shows every token with its name and value, over its sections",
    { timeout: EVERY_GUIDE_SECTION_TIMEOUT_MILLISECONDS },
    () => {
      const shown = new Map<string, string>();
      for (const section of GUIDE_SECTIONS) {
        renderAt(`/style-guide/${section.slug}`);
        for (const caption of screen
          .getByRole("main")
          .querySelectorAll("code")) {
          shown.set(
            caption.textContent,
            caption.parentElement?.textContent ?? "",
          );
        }
        cleanup();
      }
      for (const [name, value] of Object.entries(
        toCustomProperties(defaultTheme),
      )) {
        expect(shown.get(name), name).toContain(value);
      }
    },
  );

  it("shows entry cards for every area, filled and empty, and neutral", () => {
    renderAt("/style-guide/cards-and-sheets");
    const main = screen.getByRole("main");
    for (const area of areaNames) {
      expect(
        main.querySelectorAll(
          `article[data-area="${area}"][data-state="filled"]`,
        ).length,
      ).toBeGreaterThanOrEqual(1);
    }
    expect(main.querySelectorAll('article[data-state="empty"]')).toHaveLength(
      2,
    );
    expect(main.querySelectorAll('article[data-area="neutral"]')).toHaveLength(
      1,
    );
  });

  it("shows the day list: a busy day in three groups, a quiet day, an empty list, the area chips and the status chips", () => {
    renderAt("/style-guide/day-list");
    const section = within(screen.getByRole("main")).getByRole("region", {
      name: "Day list",
    });
    const textsUnder = (heading: RegExp): (string | null)[] =>
      [
        ...(within(section)
          .getByRole("heading", { name: heading })
          .closest("div")
          ?.querySelectorAll(":scope > div > span") ?? []),
      ].map((chip) => chip.textContent);
    const [busyToDo, quietToDo] = within(section).getAllByRole("region", {
      name: "To do today",
    });
    const namesIn = (group: HTMLElement | undefined): (string | null)[] =>
      group === undefined
        ? []
        : within(group)
            .getAllByRole("listitem")
            .map((line) => line.getAttribute("aria-label"));

    expect(namesIn(busyToDo)).toEqual([
      "Clean the bathroom",
      "Tidy the room",
      "Weight",
      "Next: Home routine",
    ]);
    expect(namesIn(quietToDo)).toEqual([
      "Weight",
      "Drinks",
      "Mood and energy",
      "Next: Home routine",
    ]);
    expect(
      within(section).getAllByRole("region", { name: "To watch" }),
    ).toHaveLength(1);
    expect(
      within(section).getAllByRole("region", { name: "Done" }),
    ).toHaveLength(1);
    expect(
      within(section).getByText("Nothing to do, to watch or done today"),
    ).toBeInTheDocument();
    expect(textsUnder(/^AreaChip/)).toEqual([
      "Body",
      "Sleep",
      "Activity",
      "Heart",
      "Drinks",
      "Social",
      "Learning",
      "Gym",
      "Home",
      "Day",
    ]);
    expect(textsUnder(/^StatusChip/)).toEqual([
      "Ends tomorrow",
      "Goal reached",
      "Ends today",
      "Missed",
    ]);
    expect(api.plans.requests).toEqual([]);
  });

  it("shows KPI cards with every badge color and every arrow", () => {
    renderAt("/style-guide/cards-and-sheets");
    const main = screen.getByRole("main");
    for (const direction of ["positive", "negative", "neutral"]) {
      expect(
        main.querySelectorAll(`article [data-direction="${direction}"]`).length,
      ).toBeGreaterThanOrEqual(1);
    }
    for (const trend of ["up", "down", "flat", "none"]) {
      expect(
        main.querySelectorAll(`article [data-trend="${trend}"]`).length,
      ).toBeGreaterThanOrEqual(1);
    }
  });

  it("shows every entry control", () => {
    renderAt("/style-guide/controls");
    const entry = screen.getByRole("region", { name: "Entry controls" });
    expect(
      within(entry).getByRole("group", { name: "Sample day navigation" }),
    ).toBeInTheDocument();
    expect(
      within(entry).getByRole("radiogroup", { name: "Sample mood" }),
    ).toBeInTheDocument();
    expect(
      within(entry).getByRole("radiogroup", { name: "Sample answer" }),
    ).toBeInTheDocument();
    const people = within(entry).getAllByRole("combobox", {
      name: "Sample people",
    });
    expect(people).toHaveLength(2);
    expect(people[0]).toHaveValue("Romain, sa");
    expect(
      within(entry).getByRole("combobox", { name: "Sample people, refused" }),
    ).toBeInvalid();
    expect(
      within(entry).getByRole("region", { name: "Outings" }),
    ).toHaveTextContent("2 outings · Romain, Sarah");
    expect(
      within(entry).getByRole("radiogroup", { name: "Sample beer size" }),
    ).toBeInTheDocument();
    expect(
      within(entry).getByRole("group", { name: "Sample beer" }),
    ).toHaveAttribute("data-highlight", "drinks");
    expect(
      within(entry).getByRole("button", { name: "Sample wine ABV: – %" }),
    ).toHaveAttribute("data-invalid", "true");
    expect(
      within(entry).getByRole("region", { name: "Body" }),
    ).toHaveTextContent("Last weigh-in Thu · 101.2 kg");
    expect(within(entry).getByLabelText("Sample day")).toBeInTheDocument();
    expect(
      within(entry).getByRole("textbox", { name: "Memo" }),
    ).toBeInTheDocument();
    for (const status of ["Saving…", "Saved", "Couldn't save"]) {
      expect(within(entry).getAllByText(status)).toHaveLength(2);
    }
    expect(within(entry).getAllByRole("alert").length).toBeGreaterThanOrEqual(
      2,
    );
    fireEvent.click(
      within(entry).getByRole("button", { name: "Open sample panel" }),
    );
    expect(
      screen.getByRole("dialog", { name: "Sample panel" }),
    ).toBeInTheDocument();
  });

  it("shows every chart component and its empty state", () => {
    renderAt("/style-guide/charts-and-insights");
    const charts = screen.getByRole("region", { name: "Charts" });
    expect(within(charts).getAllByRole("figure")).toHaveLength(16);
    expect(within(charts).getAllByRole("slider")).toHaveLength(14);
    expect(
      [...charts.querySelectorAll('[data-part="insight"]')].map(
        (sentence) => sentence.textContent,
      ),
    ).toEqual([
      "9 drinks this week, your most in 8 weeks",
      "5 weigh-ins on plan in a row",
    ]);
    expect(
      charts.querySelectorAll('[data-part="insight-marker"]'),
    ).toHaveLength(2);
    const stages = within(charts).getByRole("figure", {
      name: "Sample nights by stage",
    });
    expect(stages.querySelectorAll('[data-part="segment"]')).toHaveLength(40);
    expect(
      within(stages).getByRole("list", { name: "Sample stages" }),
    ).toHaveTextContent("DeepREMLightAwake");
    const weight = within(charts).getByRole("figure", {
      name: "Sample weight",
    });
    expect(
      weight.querySelector('[data-part="line"][data-tone="projection"]'),
    ).not.toBeNull();
    expect(
      weight.querySelector('[data-part="line"][data-outside="true"]'),
    ).not.toBeNull();
    const daily = within(charts).getByRole("figure", {
      name: "Sample weight, day by day",
    });
    expect(within(daily).getByRole("slider")).toHaveAttribute(
      "aria-valuemax",
      "30",
    );
    expect(
      within(charts).getByText("Log two weights to see the curve"),
    ).toBeInTheDocument();
    expect(within(charts).getByText("Not enough data yet")).toBeInTheDocument();
    expect(within(charts).getAllByRole("progressbar")).toHaveLength(8);
    expect(
      within(charts)
        .getAllByText("2 over your max")
        .map((badge) => badge.getAttribute("data-direction")),
    ).toEqual(["negative", "negative"]);
    expect(
      within(charts).getByText("2nd alcohol-free week in a row"),
    ).toHaveAttribute("data-direction", "positive");
    expect(
      within(charts).getByRole("progressbar", { name: "Alcohol in Week 45" }),
    ).toHaveAttribute("aria-valuetext", "0 of 7 max");
    expect(within(charts).getByText("Not tracked yet")).toBeInTheDocument();
    const health = within(charts).getByRole("group", { name: "Health" });
    fireEvent.focus(health);
    expect(within(charts).getByRole("tooltip")).toHaveTextContent(
      "Weight plan50 / 100",
    );
    fireEvent.blur(health);
    expect(
      within(charts)
        .getByRole("progressbar", { name: "Running this week" })
        .closest("[data-layout]"),
    ).toHaveAttribute("data-layout", "inline");
    expect(
      within(charts).getByRole("progressbar", {
        name: "Alcohol energy this week",
      }).firstElementChild,
    ).toHaveAttribute("data-tone", "muted");
    expect(
      within(charts).getByText(
        "5.1 drinks a week on average · max kept in 6 of 8 weeks",
      ),
    ).toBeInTheDocument();
    const trend = within(charts).getByRole("img", {
      name: "Sample weights over sixty days, from 101 kg to 95.6 kg.",
    });
    expect(trend.querySelector('[data-part="latest"]')).not.toBeNull();
    expect(
      within(charts).getByRole("img", {
        name: "One sample weight only: the trend cannot be drawn yet.",
      }),
    ).toHaveTextContent("Log two weights to see the journey");
    expect(
      within(charts).getByLabelText("Sample week against the previous one"),
    ).toBeInTheDocument();
    expect(
      within(charts).getByRole("heading", { level: 1, name: "Sample area" }),
    ).toBeInTheDocument();
    expect(
      within(charts).getByText("No Garmin data yet. Sync Garmin to import it."),
    ).toBeInTheDocument();
    expect(
      within(charts).getByRole("list", { name: "Sample records" }),
    ).toBeInTheDocument();
  });

  it("shows the hero card, the milestone card and the records list", () => {
    renderAt("/style-guide/cards-and-sheets");
    const cards = screen.getByRole("region", { name: "Cards" });
    expect(
      within(cards).getAllByRole("heading", {
        level: 3,
        name: "Evolution score",
      }),
    ).toHaveLength(2);
    expect(within(cards).getAllByText("/ 1000")).toHaveLength(2);
    expect(within(cards).getAllByText("last 30 days of habits")).toHaveLength(
      2,
    );
    expect(within(cards).getByText("+38")).toHaveAttribute(
      "data-direction",
      "positive",
    );
    expect(
      within(cards).getByRole("img", {
        name: "Sample evolution scores from 352 up to 436 over 26 weeks.",
      }),
    ).toBeInTheDocument();
    expect(
      within(cards).queryByText("Not tracked yet"),
    ).not.toBeInTheDocument();
    expect(
      within(cards).getAllByText("English, reading, vocabulary"),
    ).toHaveLength(2);
    const [learning] = within(cards).getAllByRole("group", {
      name: "Learning",
    });
    if (learning === undefined) {
      throw new Error("The hero card has no Learning pillar");
    }
    fireEvent.focus(learning);
    expect(within(cards).getByRole("tooltip")).toHaveTextContent(
      "English watching84 / 12017 episodes in 30 days · 5 a week",
    );
    fireEvent.blur(learning);
    expect(within(cards).getByText("No score history yet")).toBeInTheDocument();
    const [health] = within(cards).getAllByRole("group", { name: "Health" });
    if (health === undefined) {
      throw new Error("The hero card has no Health pillar");
    }
    fireEvent.mouseEnter(health);
    expect(within(cards).getByRole("tooltip")).toHaveTextContent(
      "Sleep78 / 100",
    );
    fireEvent.mouseLeave(health);
    expect(
      within(cards).getAllByRole("heading", {
        level: 3,
        name: "Next milestone",
      }),
    ).toHaveLength(1);
    expect(
      within(cards).getByRole("progressbar", { name: "Under 100 kg" }),
    ).toHaveAttribute("aria-valuenow", "85");
    expect(
      within(cards).getAllByRole("list", { name: "Records" }),
    ).toHaveLength(2);
    expect(
      within(cards).getByText("No milestone or record yet"),
    ).toBeInTheDocument();
    expect(
      within(
        within(cards).getByRole("list", { name: "Sample records" }),
      ).getAllByRole("listitem"),
    ).toHaveLength(3);
    expect(within(cards).getByText("so far today")).toHaveAttribute(
      "data-trend",
      "none",
    );
  });

  it("shows the parts of the Files explorer, the four of the first Files page included", () => {
    renderAt("/style-guide/files");
    const files = screen.getByRole("region", { name: "Files explorer" });

    expect(
      within(files).getByRole("navigation", { name: "Sample folders" }),
    ).toBeInTheDocument();
    expect(within(files).getByLabelText("Sample password")).toHaveAttribute(
      "type",
      "password",
    );
    expect(
      within(files).getByRole("toolbar", { name: "Sample file actions" }),
    ).toBeInTheDocument();
    expect(
      within(files).getByRole("checkbox", { name: "Sample selected row" }),
    ).toBeChecked();
    expect(
      within(files).getByRole("tree", { name: "Sample folders" }),
    ).toBeInTheDocument();
    expect(
      within(files).getByRole("separator", { name: "Resize the sample pane" }),
    ).toHaveAttribute("aria-valuenow", "248");
    expect(
      within(files).getByRole("group", { name: "Sample folder status" }),
    ).toHaveTextContent("213 GB free of 930 GB");
    expect(
      within(files).getByText("No folder at “Photos/2030”"),
    ).toHaveAttribute("role", "alert");

    fireEvent.click(
      within(files).getByRole("button", { name: "Open the sample menu" }),
    );
    fireEvent.click(
      screen.getByRole("menuitem", { name: "Pin to Quick access" }),
    );
    expect(within(files).getByText("Chosen: pin")).toBeInTheDocument();

    fireEvent.click(
      within(files).getByRole("button", { name: "Open the sample sheet" }),
    );
    expect(
      screen.getByRole("dialog", { name: "Sample actions" }),
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "Close the sample sheet" }),
    );
    fireEvent.click(
      within(files).getByRole("button", { name: "Open the sample viewer" }),
    );
    expect(
      screen.getByRole("dialog", { name: "Sample preview" }),
    ).toBeInTheDocument();
  });

  it("shows the quantity formats", () => {
    renderAt("/style-guide/formats");
    const formats = screen.getByRole("region", { name: "Quantity formats" });
    for (const text of [
      "83 cl",
      "1.33 L",
      "3 drinks",
      "1 drink",
      "3 of 7 max",
      "≈ 8.6 standard units",
      "82.45 kg",
      "2 cups",
    ]) {
      expect(within(formats).getByText(text)).toBeInTheDocument();
    }
  });

  it("shows the hatched surface and the date and time formats", () => {
    renderAt("/style-guide/charts-and-insights");
    expect(screen.getByTestId("hatched-surface")).toBeInTheDocument();
    cleanup();
    renderAt("/style-guide/formats");
    const formats = screen.getByRole("region", {
      name: "Date and time formats",
    });
    expect(within(formats).getByText("14:00")).toBeInTheDocument();
    expect(within(formats).getByText("Wed 11 Nov")).toBeInTheDocument();
    expect(within(formats).getByText("11/11/2026")).toBeInTheDocument();
  });

  it("shows the not-found, error and unreachable states", () => {
    renderAt("/style-guide/states");
    const states = screen.getByRole("region", { name: "States" });
    for (const title of [
      "Page not found",
      "Something went wrong",
      "LifeOS can't reach its server",
    ]) {
      expect(
        within(states).getByRole("heading", { name: title }),
      ).toBeInTheDocument();
    }
    expect(within(states).getByText("Technical details")).toBeInTheDocument();
  });

  it("shows the area squares, in two sizes, and the three headline tones", () => {
    renderAt("/style-guide/controls");
    const components = screen.getByRole("region", { name: "Components" });
    for (const size of ["sm", "md"]) {
      expect(
        components.querySelectorAll(`[data-area][data-size="${size}"]`).length,
      ).toBeGreaterThanOrEqual(7);
    }
    cleanup();
    renderAt("/style-guide/cards-and-sheets");
    const cards = screen.getByRole("region", { name: "Cards" });
    expect(
      [...cards.querySelectorAll("dd[data-tone]")].map((headline) => [
        headline.textContent,
        headline.getAttribute("data-tone"),
      ]),
    ).toEqual([
      ["On track", "positive"],
      ["Catching up", "neutral"],
      ["Behind plan", "negative"],
    ]);
  });

  it("shows the learning components: covers in three sizes, media tiles, search and episode select", () => {
    renderAt("/style-guide/learning");
    const learning = within(screen.getByRole("main")).getByRole("region", {
      name: "Learning",
    });

    expect(
      ["large", "medium", "small"].map((size) =>
        within(learning)
          .getByRole("img", { name: `No cover for Sample cover ${size}` })
          .parentElement?.getAttribute("data-size"),
      ),
    ).toEqual(["lg", "md", "sm"]);
    expect(
      within(learning)
        .getAllByRole("article")
        .map((tile) => tile.getAttribute("data-layout")),
    ).toEqual(["shelf", "feature", "row"]);
    expect(
      within(learning).getByRole("combobox", { name: "Sample search" }),
    ).toHaveAttribute("aria-expanded", "false");
    expect(
      within(learning).getByRole("combobox", { name: "Sample episode" }),
    ).toHaveValue("1-1");
  });

  it("shows the routines: state marks, the sheet, the empty states and the statistics", () => {
    renderAt("/style-guide/routines");
    const plans = within(screen.getByRole("main")).getByRole("region", {
      name: "Routines",
    });

    for (const state of [
      "Planned",
      "Done",
      "Declined",
      "Postponed",
      "Missed",
    ]) {
      expect(
        within(plans).getAllByRole("img", { name: state }).length,
      ).toBeGreaterThan(0);
    }
    expect(
      within(plans)
        .getAllByRole("heading", { level: 2 })
        .map((heading) => heading.textContent),
    ).toEqual([
      "Routines",
      "Home3",
      "Gym1",
      "Running1",
      "Reading1",
      "Other1",
      "Period goals",
      "Per routine",
    ]);
    expect(
      within(plans)
        .getAllByRole("progressbar")
        .map((track) => track.getAttribute("aria-valuetext")),
    ).toEqual([
      "Until Sun 22 Nov: 0 of 1 time",
      "This week: 40 of 100 pages · 40 %",
      "This week: 1 of 3 times",
    ]);
    expect(within(plans).getByText(/^No routine yet\./)).toBeInTheDocument();
    expect(within(plans).getByLabelText("Routines kept")).toBeInTheDocument();
    expect(plans).not.toHaveTextContent(/\bplans?\b/i);
    expect(within(plans).getByRole("table")).toBeInTheDocument();
    expect(api.plans.requests).toEqual([]);
  });

  it("shows the calendar components: view menu, swatches, rows, switches, time fields, the month grid, its phone form and the week lists", () => {
    renderAt("/style-guide/calendar");
    const calendar = within(screen.getByRole("main")).getByRole("region", {
      name: "Calendar",
    });

    expect(
      within(calendar).getByRole("button", { name: "View: Month" }),
    ).toBeInTheDocument();
    expect(
      within(calendar).getByRole("radiogroup", { name: "Sample color" }),
    ).toBeInTheDocument();
    expect(
      within(calendar).getByRole("switch", { name: "Show My calendar" }),
    ).toBeChecked();
    expect(
      within(calendar).getByRole("switch", { name: "Show Work" }),
    ).not.toBeChecked();
    expect(
      within(calendar).getByRole("button", { name: "Add sample calendar" }),
    ).toBeInTheDocument();
    expect(
      within(calendar).getByRole("switch", { name: "Belgian holidays" }),
    ).toBeChecked();
    expect(
      within(calendar).getByRole("switch", { name: "Outings" }),
    ).not.toBeChecked();
    expect(within(calendar).getByLabelText("Sample start time")).toHaveValue(
      "14:00",
    );
    expect(
      within(calendar).getByLabelText("Sample end time"),
    ).toHaveAccessibleDescription("Must be after the start");
    const [month, phoneMonth] = within(calendar).getAllByTestId("month-weeks");
    const week = within(calendar).getByTestId("week-columns");
    if (month === undefined || phoneMonth === undefined) {
      throw new Error("The guide shows the month grid in its two forms");
    }
    expect(
      within(
        within(month).getByRole("list", {
          name: "On any day, week of 9 November",
        }),
      )
        .getAllByRole("button")
        .map((chip) => [chip.textContent, chip.getAttribute("data-standing")]),
    ).toEqual([
      ["Stretching2/3", "open"],
      ["Runs of the week3/3", "done"],
      ["Weekly reading25 %", "missed"],
    ]);
    expect(
      within(month).getByRole("button", { name: "11 November, 10 items" }),
    ).toHaveAttribute("aria-current", "date");
    expect(
      within(month)
        .getAllByTestId("more")
        .map((more) => more.textContent),
    ).toEqual(["+8"]);
    expect(
      within(month)
        .getAllByRole("listitem")
        .filter((entry) => entry.hasAttribute("data-state"))
        .map((entry) => entry.getAttribute("data-state"))
        .slice(0, 5),
    ).toEqual(["done", "postponed", "declined", "missed", "planned"]);
    expect(month).toHaveTextContent("101.2 kg");
    expect(within(phoneMonth).queryByRole("list")).toBeNull();
    expect(
      within(phoneMonth).getByRole("button", { name: "12 November, 2 items" }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(
      within(phoneMonth).getByRole("button", { name: "11 November, 10 items" }),
    ).toHaveTextContent("11+6");
    expect(
      within(
        within(calendar).getByRole("region", { name: "On any day" }),
      ).getAllByRole("button"),
    ).toHaveLength(3);
    expect(within(week).getAllByRole("listitem")).toHaveLength(20);
    expect(within(week).queryByTestId("more")).toBeNull();
    expect(within(week).getByText("Nothing")).toBeInTheDocument();
    expect(
      within(week).getAllByRole("listitem", { name: "Dentist" })[0],
    ).toHaveTextContent("14:30Dentist");
    expect(within(calendar).queryByTestId("now-line")).toBeNull();
    expect(calendar).not.toHaveTextContent(/hour grid of|hatched free hours/);
  });

  it("shows the components of the sheet: plain cards, timer, plain-text deltas, time field and hatched bar", () => {
    renderAt("/style-guide/cards-and-sheets");
    const sheet = within(screen.getByRole("main")).getByRole("region", {
      name: "Sheet",
    });

    expect(
      within(sheet)
        .getAllByRole("article")
        .map((card) => card.getAttribute("data-surface")),
    ).toEqual(["plain", "plain", "plain", "plain", "plain"]);
    expect(
      within(sheet)
        .getAllByRole("timer")
        .map((timer) => timer.getAttribute("aria-label")),
    ).toEqual([
      "5 h 12 min 08 s",
      "3 d 4 h 12 min",
      "2 mo 3 d 4 h",
      "7 h 19 min 38 s",
    ]);
    expect(
      within(sheet).getByRole("timer", { name: "7 h 19 min 38 s" }),
    ).toHaveAttribute("data-size", "compact");
    expect(
      sheet.querySelector('[data-delta="text"][data-size="sm"]'),
    ).not.toBeNull();
    expect(sheet.querySelector('[data-delta="badge"]')).toBeNull();
    expect(
      sheet.querySelectorAll('[data-delta="text"]').length,
    ).toBeGreaterThanOrEqual(4);
    expect(
      within(sheet).getByRole("button", { name: "Sample last drink: 16:28" }),
    ).toBeInTheDocument();
    expect(
      within(sheet).getByRole("button", {
        name: "Sample time not set: not set",
      }),
    ).toHaveTextContent("--:--");
    expect(
      within(sheet).getByRole("progressbar", { name: "Sample pillar" }),
    ).toHaveAttribute("data-state", "missing");
    fireEvent.focus(within(sheet).getByRole("group", { name: "Learning" }));
    expect(within(sheet).getByRole("tooltip")).toHaveTextContent(
      "English watching84 / 12017 episodes in 30 days · 5 a week",
    );
    fireEvent.blur(within(sheet).getByRole("group", { name: "Learning" }));
    const overTheMax = within(sheet).getByRole("progressbar", {
      name: "Sample alcohol this week",
    });
    expect(overTheMax).toHaveAttribute("aria-valuetext", "8 of 7 max");
    expect(
      overTheMax.parentElement?.querySelector('[data-tone="negative"]'),
    ).toHaveTextContent("8");
  });

  it("lists every section in its menu, the current one marked", () => {
    renderAt("/style-guide/charts-and-insights");
    const menu = screen.getByRole("navigation", {
      name: "Style guide sections",
    });
    expect(
      within(menu)
        .getAllByRole("link")
        .map((link) => [link.textContent, link.getAttribute("href")]),
    ).toEqual([
      ["Colors", "/style-guide/colors"],
      ["Typography", "/style-guide/typography"],
      ["Spacing and radii", "/style-guide/spacing-and-radii"],
      ["Controls", "/style-guide/controls"],
      ["Cards and sheets", "/style-guide/cards-and-sheets"],
      ["Today hero", "/style-guide/today-hero"],
      ["Day list", "/style-guide/day-list"],
      ["Charts and insights", "/style-guide/charts-and-insights"],
      ["Calendar", "/style-guide/calendar"],
      ["Routines", "/style-guide/routines"],
      ["Learning", "/style-guide/learning"],
      ["Gym figures", "/style-guide/gym-figures"],
      ["Pixel character", "/style-guide/pixel-character"],
      ["Badges", "/style-guide/badges"],
      ["Chest and coin", "/style-guide/chest-and-coin"],
      ["Files", "/style-guide/files"],
      ["Updates and status", "/style-guide/updates-and-status"],
      ["Fresh start", "/style-guide/fresh-start"],
      ["Studio", "/style-guide/studio"],
      ["States", "/style-guide/states"],
      ["Formats", "/style-guide/formats"],
    ]);
    expect(
      within(menu).getByRole("link", { name: "Charts and insights" }),
    ).toHaveAttribute("aria-current", "page");
    expect(
      within(menu).getByRole("link", { name: "Colors" }),
    ).not.toHaveAttribute("aria-current");
  });

  it(
    "shows one section per address, and every earlier section somewhere",
    { timeout: EVERY_GUIDE_SECTION_TIMEOUT_MILLISECONDS },
    () => {
      const titles: string[] = [];
      for (const section of GUIDE_SECTIONS) {
        renderAt(`/style-guide/${section.slug}`);
        const pane = screen.getByTestId("guide-pane-default");
        titles.push(
          ...[
            ...pane.querySelectorAll(":scope > div > section > div > h2"),
          ].map((heading) => heading.textContent),
        );
        cleanup();
      }
      expect(titles).toEqual([
        "Colors",
        "Typography",
        "Spacing, layout and radii",
        "Components",
        "Entry controls",
        "Cards",
        "Sheet",
        "Today hero",
        "Day list",
        "Charts",
        "Hatched surface and chart tokens",
        "Calendar",
        "Routines",
        "Learning",
        "Gym figures",
        "Pixel character",
        "Pixel badges",
        "Pixel chest",
        "Files explorer",
        "Updates and status",
        "Fresh start",
        "Studio",
        "States",
        "Date and time formats",
        "Quantity formats",
      ]);
    },
  );

  it("follows the section menu and keeps the theme and the comparison in the address", () => {
    const router = renderAt(
      "/style-guide/colors?theme=default-dark&compare=default",
    );
    fireEvent.click(screen.getByRole("link", { name: "Day list" }));
    expect(router.state.location.pathname).toBe("/style-guide/day-list");
    expect(router.state.location.search).toBe(
      "?theme=default-dark&compare=default",
    );
    expect(screen.getByTestId("guide-pane-default-dark")).toBeInTheDocument();
    expect(screen.getByTestId("guide-pane-default")).toBeInTheDocument();
  });
});

describe('route "/areas/gym/guided/:routineId"', () => {
  it("fills the screen with the guided view, without the sidebar or the top bar", async () => {
    const api = new FakeApi("2026-11-11");
    api.install();
    const routine = api.gym.addRoutine({
      name: "Home routine",
      exercises: [{ exerciseId: 1, sets: 3, reps: 8 }],
    });
    renderAt(`/areas/gym/guided/${String(routine.id)}`);

    expect(
      await screen.findByRole("region", { name: "Current exercise" }),
    ).toHaveTextContent("Push-up");
    expect(screen.queryByRole("navigation")).toBeNull();
    expect(screen.queryByRole("link", { name: "Today" })).toBeNull();
    expect(screen.queryByRole("searchbox")).toBeNull();
  });

  it("goes back to the Gym page when the guided view is left", async () => {
    const api = new FakeApi("2026-11-11");
    api.install();
    const routine = api.gym.addRoutine({
      name: "Home routine",
      exercises: [{ exerciseId: 1, sets: 3, reps: 8 }],
    });
    renderAt(`/areas/gym/guided/${String(routine.id)}`);
    await screen.findByRole("region", { name: "Current exercise" });

    fireEvent.click(screen.getByRole("button", { name: "Leave" }));

    expect(
      await within(screen.getByRole("main")).findByRole("heading", {
        level: 1,
        name: "Gym",
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Gym" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("starts a routine from its card on the Gym page", async () => {
    const api = new FakeApi("2026-11-11");
    api.install();
    api.gym.addRoutine({
      name: "Home routine",
      exercises: [{ exerciseId: 1, sets: 3, reps: 8 }],
    });
    renderAt("/areas/gym");

    fireEvent.click(
      within(
        await screen.findByRole("listitem", { name: "Home routine" }),
      ).getByRole("button", { name: "Start" }),
    );

    expect(
      await screen.findByRole("region", { name: "Current exercise" }),
    ).toHaveTextContent("Set 1 of 3");
  });

  it("shows the not-found page for a routine identifier that is not a number", async () => {
    renderAt("/areas/gym/guided/abc");

    expect(
      await screen.findByRole("heading", { name: "Page not found" }),
    ).toBeInTheDocument();
  });
});

describe('route "/areas/:area"', () => {
  it.each(AREA_LABELS)("opens the %s page from the sidebar", (label) => {
    renderAt("/");
    fireEvent.click(screen.getByRole("link", { name: label }));
    expect(
      within(screen.getByRole("main")).getByRole("heading", {
        level: 1,
        name: label,
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: label })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: "Today" })).not.toHaveAttribute(
      "aria-current",
    );
  });

  it("shows the not-found page for an unknown area", async () => {
    renderAt("/areas/nicotine");
    expect(
      await within(screen.getByRole("main")).findByRole("heading", {
        level: 1,
        name: "Page not found",
      }),
    ).toBeInTheDocument();
  });
});

describe("the error states", () => {
  it("shows the not-found page inside the shell for an unknown route, and leads back to Today", async () => {
    renderAt("/nowhere");
    const main = screen.getByRole("main");
    expect(
      within(main).getByRole("heading", { level: 1, name: "Page not found" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Areas" })).toBeInTheDocument();
    fireEvent.click(within(main).getByRole("button", { name: "Go to Today" }));
    expect(
      await within(main).findByRole("heading", {
        level: 1,
        name: "Wed 11 Nov",
      }),
    ).toBeInTheDocument();
  });

  it("shows the error page inside the shell when a page fails", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    function FailingPage(): never {
      throw new Error("The page broke");
    }
    const router = createMemoryRouter(
      [
        {
          path: "/",
          element: <AppLayout />,
          children: [
            {
              errorElement: <RouteError showDetails />,
              children: [{ index: true, element: <FailingPage /> }],
            },
          ],
        },
      ],
      { initialEntries: ["/"] },
    );
    render(
      <AppProviders client={createDataClient({ retries: 0 })}>
        <RouterProvider router={router} />
      </AppProviders>,
    );
    const main = screen.getByRole("main");
    expect(
      within(main).getByRole("heading", { name: "Something went wrong" }),
    ).toBeInTheDocument();
    expect(
      within(main).getByRole("button", { name: "Reload" }),
    ).toBeInTheDocument();
    expect(within(main).getByText(/The page broke/)).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Areas" })).toBeInTheDocument();
  });

  it("hides the technical details outside development", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    function FailingPage(): never {
      throw new Error("The page broke");
    }
    const router = createMemoryRouter(
      [
        {
          path: "/",
          errorElement: <RouteError showDetails={false} />,
          element: <FailingPage />,
        },
      ],
      { initialEntries: ["/"] },
    );
    render(<RouterProvider router={router} />);
    expect(
      screen.getByRole("heading", { name: "Something went wrong" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Technical details")).toBeNull();
  });

  it("says when the server cannot be reached, and comes back on retry", async () => {
    const api = new FakeApi("2026-11-11");
    api.offline = true;
    api.install();
    renderAt("/");
    const main = screen.getByRole("main");
    expect(
      await within(main).findByRole("heading", {
        name: "LifeOS can't reach its server",
      }),
    ).toBeInTheDocument();
    api.offline = false;
    fireEvent.click(within(main).getByRole("button", { name: "Retry" }));
    expect(
      await within(main).findByRole("heading", {
        level: 1,
        name: "Wed 11 Nov",
      }),
    ).toBeInTheDocument();
  });
});

describe("the app on a narrow screen", () => {
  it("opens an area from the drawer and closes it", () => {
    setViewportWidth(NARROW_VIEWPORT_WIDTH);
    renderAt("/");
    fireEvent.click(screen.getByRole("button", { name: "Open navigation" }));
    fireEvent.click(screen.getByRole("link", { name: "Drinks" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 1, name: "Drinks" }),
    ).toBeInTheDocument();
  });

  it("navigates from the drawer and closes it", () => {
    setViewportWidth(NARROW_VIEWPORT_WIDTH);
    renderAt("/");
    expect(screen.queryByRole("link", { name: "Style guide" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Open navigation" }));
    fireEvent.click(screen.getByRole("link", { name: "Style guide" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 1, name: "Style guide" }),
    ).toBeInTheDocument();
  });
});

describe('route "/calendar"', () => {
  function shell(): HTMLElement {
    const main = screen.getByRole("main");
    const element = main.closest<HTMLElement>("[data-bleed]");
    if (element === null) {
      throw new Error("The shell says whether it bleeds");
    }
    return element;
  }

  it("renders the calendar edge to edge inside the shell", () => {
    renderAt("/calendar?date=2026-11-14");
    const main = screen.getByRole("main");

    expect(
      within(main).getByRole("heading", { level: 1, name: "Calendar" }),
    ).toBeInTheDocument();
    expect(
      within(main).getByRole("button", { name: "View: Month" }),
    ).toBeInTheDocument();
    expect(
      within(main).getByRole("group", { name: "Period" }),
    ).toHaveTextContent("November 2026");
    expect(shell()).toHaveAttribute("data-bleed", "true");
    expect(screen.getByRole("banner")).toBeInTheDocument();
  });

  it("keeps the other pages inside their frame", () => {
    renderAt("/");

    expect(shell()).toHaveAttribute("data-bleed", "false");
  });

  it("reads the view and the date from the address", () => {
    renderAt("/calendar?view=week&date=2026-12-10");

    expect(screen.getByRole("group", { name: "Period" })).toHaveTextContent(
      "7 – 13 Dec 2026",
    );
    expect(
      screen.getByRole("button", { name: "View: Week" }),
    ).toBeInTheDocument();
  });

  it("falls back to the month for an unknown view", () => {
    renderAt("/calendar?view=fortnight&date=2026-11-14");

    expect(
      screen.getByRole("button", { name: "View: Month" }),
    ).toBeInTheDocument();
  });

  it.each(["day", "workWeek"])(
    "shows the former %s address as the week",
    (former) => {
      renderAt(`/calendar?view=${former}&date=2026-11-14`);

      expect(
        screen.getByRole("button", { name: "View: Week" }),
      ).toBeInTheDocument();
      expect(screen.getByRole("group", { name: "Period" })).toHaveTextContent(
        "9 – 15 Nov 2026",
      );
    },
  );

  it("keeps the view, the date and the open day in the address while moving", () => {
    const router = renderAt("/calendar?view=week&date=2026-11-14");
    const period = screen.getByRole("group", { name: "Period" });

    fireEvent.click(within(period).getByRole("button", { name: "Next" }));

    expect(period).toHaveTextContent("16 – 22 Nov 2026");
    expect(router.state.location.search).toBe("?view=week&date=2026-11-21");

    fireEvent.click(
      screen.getByRole("button", { name: "Mon 16 Nov, 0 items" }),
    );

    expect(router.state.location.search).toBe(
      "?view=week&date=2026-11-21&day=2026-11-16",
    );
    expect(
      screen.getByRole("dialog", { name: "Mon 16 Nov 2026" }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Close the day" }));

    expect(router.state.location.search).toBe("?view=week&date=2026-11-21");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("opens the day given by the address, and none for a day that does not exist", () => {
    renderAt("/calendar?view=month&date=2026-11-14&day=2026-11-10");

    expect(
      screen.getByRole("dialog", { name: "Tue 10 Nov 2026" }),
    ).toBeInTheDocument();
    cleanup();

    renderAt("/calendar?view=month&date=2026-02-14&day=2026-02-31");

    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("opens on the month on a narrow screen, with a day listed under it", () => {
    setViewportWidth(NARROW_VIEWPORT_WIDTH);
    renderAt("/calendar?date=2026-11-14");

    expect(
      screen.getByRole("button", { name: "View: Month" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Period" })).toHaveTextContent(
      "November 2026",
    );
    expect(
      screen.getByRole("region", { name: "Sat 14 Nov 2026" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

describe('the "Calendars" section of the sidebar', () => {
  it('sits under "Areas", with the user calendars only and "Add calendar"', async () => {
    renderAt("/");
    const navigation = screen.getByRole("navigation", { name: "Main" });
    const calendars = within(navigation).getByRole("region", {
      name: "Calendars",
    });

    expect(
      await within(calendars).findByRole("link", { name: "My calendar" }),
    ).toHaveAttribute("href", "/calendar");
    expect(
      within(calendars)
        .getAllByRole("link")
        .map((link) => link.textContent),
    ).toEqual(["My calendar", "Professional"]);
    expect(
      within(calendars).getByRole("button", { name: "Add calendar" }),
    ).toBeInTheDocument();
    expect(
      within(navigation)
        .getAllByRole("heading", { level: 2 })
        .map((heading) => heading.textContent),
    ).toEqual(["Areas", "Calendars", "Milestones", "Statistics", "Others"]);
  });

  it("leads to the calendar page from a calendar row", async () => {
    renderAt("/style-guide");
    const calendars = screen.getByRole("region", { name: "Calendars" });

    fireEvent.click(
      await within(calendars).findByRole("link", { name: "Professional" }),
    );

    expect(
      within(screen.getByRole("main")).getByRole("heading", {
        level: 1,
        name: "Calendar",
      }),
    ).toBeInTheDocument();
  });

  it("opens the calendar panel from the add row", async () => {
    renderAt("/");
    const calendars = screen.getByRole("region", { name: "Calendars" });
    await within(calendars).findByRole("link", { name: "My calendar" });

    fireEvent.click(
      within(calendars).getByRole("button", { name: "Add calendar" }),
    );

    expect(
      screen.getByRole("dialog", { name: "New calendar" }),
    ).toBeInTheDocument();
  });
});

describe('route "/routines"', () => {
  it('opens from "Routines" in the sidebar, under "Today", and marks it as the current page', async () => {
    const router = renderAt("/");
    const navigation = screen.getByRole("navigation", { name: "Main" });
    const links = within(navigation).getAllByRole("link");
    const plans = within(navigation).getByRole("link", { name: "Routines" });

    expect(plans).toHaveAttribute("href", "/routines");
    expect(
      within(navigation).queryByRole("link", { name: "Plans" }),
    ).toBeNull();
    expect(links.indexOf(plans)).toBe(
      links.indexOf(within(navigation).getByRole("link", { name: "Today" })) +
        1,
    );
    fireEvent.click(plans);

    expect(router.state.location.pathname).toBe("/routines");
    expect(
      await within(screen.getByRole("main")).findByRole("heading", {
        level: 1,
        name: "Routines",
      }),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole("navigation", { name: "Main" })).getByRole(
        "link",
        { name: "Routines" },
      ),
    ).toHaveAttribute("aria-current", "page");
    expect(
      within(screen.getByRole("navigation", { name: "Main" })).getByRole(
        "link",
        { name: "Today" },
      ),
    ).not.toHaveAttribute("aria-current");
  });

  it("sends the former address /plans to /routines, with what it asked for", async () => {
    api.plans.plans = [vacuumPlan()];
    const router = renderAt("/plans?plan=1");

    expect(
      await screen.findByRole("dialog", { name: "Edit routine" }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/routines");
    expect(router.state.location.search).toBe("?plan=1");
    expect(router.state.historyAction).toBe("REPLACE");
  });

  it("keeps the view and the open panel in the address", async () => {
    api.plans.plans = [vacuumPlan()];
    const router = renderAt("/routines");

    fireEvent.click(await screen.findByRole("link", { name: "Statistics" }));
    expect(router.state.location.search).toBe("?view=statistics");

    await router.navigate("/routines");
    const add = await screen.findByRole("button", { name: "New routine" });
    await waitFor(() => {
      expect(add).toBeEnabled();
      expect(
        screen.getByRole("link", { name: "Statistics" }),
      ).not.toHaveAttribute("aria-current");
    });
    fireEvent.click(add);
    expect(router.state.location.search).toBe("?plan=new");
    expect(
      await screen.findByRole("dialog", { name: "New routine" }),
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "Close the routine panel" }),
    );
    expect(router.state.location.search).toBe("");
  });

  it("opens the panel of a routine from its address, and the statistics from theirs", async () => {
    api.plans.plans = [vacuumPlan()];
    renderAt("/routines?plan=1");

    const panel = await screen.findByRole("dialog", { name: "Edit routine" });
    expect(within(panel).getByLabelText("Name")).toHaveValue("Vacuum");
    cleanup();

    renderAt("/routines?view=statistics");
    expect(
      await screen.findByRole("radiogroup", { name: "Statistics over" }),
    ).toBeInTheDocument();
  });

  it("ignores a view and a routine it does not know", async () => {
    renderAt("/routines?view=wallpapers&plan=abc");

    expect(await screen.findByText(/^No routine yet\./)).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("goes from the routines of Today to the Routines page", async () => {
    api.plans.plans = [vacuumPlan()];
    const router = renderAt("/");

    fireEvent.click(
      await screen.findByRole("button", { name: "All routines" }),
    );

    expect(router.state.location.pathname).toBe("/routines");
  });

  it("opens the new routine form from an empty day of Today", async () => {
    api.settings = { themeId: "default", styleId: "atlas" };
    api.setDay(TODAY, {
      weightKg: 82.1,
      drinks: [{ type: "water", quantity: 6 }],
      mood: 4,
      energy: 2,
    });
    const router = renderAt("/");

    fireEvent.click(
      await screen.findByRole("button", { name: "Plan a routine" }),
    );

    expect(router.state.location.pathname).toBe("/routines");
    expect(router.state.location.search).toBe("?plan=new");
    expect(
      await screen.findByRole("dialog", { name: "New routine" }),
    ).toBeInTheDocument();
  });

  it("starts the guided gym routine of a routine", async () => {
    const plan = gymPlan();
    api.plans.plans = [
      {
        ...plan,
        next:
          plan.next === null
            ? null
            : { ...plan.next, dueOn: TODAY, plannedOn: TODAY, shownOn: TODAY },
      },
    ];
    const router = renderAt("/routines");

    fireEvent.click(await screen.findByRole("button", { name: "Start" }));

    expect(router.state.location.pathname).toBe("/areas/gym/guided/4");
  });
});

describe('the "Milestones" section of the sidebar', () => {
  it('lists "Character", "Achievements" and "Shop", between "Calendars" and "Others"', () => {
    renderAt("/");
    const milestones = screen.getByRole("region", { name: "Milestones" });

    expect(
      within(milestones)
        .getAllByRole("link")
        .map((link) => [link.textContent, link.getAttribute("href")]),
    ).toEqual([
      ["Character", "/milestones/character"],
      ["Achievements", "/milestones/achievements"],
      ["Shop", "/milestones/shop"],
    ]);
    expect(screen.queryByRole("link", { name: "Records" })).toBeNull();
  });

  it("opens the Achievements page and marks it as the current page", async () => {
    api.achievements = ACHIEVEMENTS;
    renderAt("/");

    fireEvent.click(screen.getByRole("link", { name: "Achievements" }));

    expect(
      await within(screen.getByRole("main")).findByRole("heading", {
        level: 1,
        name: "Achievements",
      }),
    ).toBeInTheDocument();
    expect(await screen.findByText("4 of 17")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Achievements" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("opens the Shop page with the balance", async () => {
    api.coins = COINS;
    renderAt("/");

    fireEvent.click(screen.getByRole("link", { name: "Shop" }));

    expect(
      await within(screen.getByRole("main")).findByRole("heading", {
        level: 1,
        name: "Shop",
      }),
    ).toBeInTheDocument();
    expect(await screen.findByText("130 coins")).toBeInTheDocument();
  });

  it('follows "All achievements" from the Character page', async () => {
    api.character = CHARACTER;
    api.achievements = ACHIEVEMENTS;
    const router = renderAt("/milestones/character");

    fireEvent.click(
      await screen.findByRole("button", { name: "All achievements" }),
    );

    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/milestones/achievements");
    });
    expect(
      await screen.findByRole("list", { name: "Achievements" }),
    ).toBeInTheDocument();
  });

  it("keeps the filters, the sort and the open achievement in the address", async () => {
    api.achievements = ACHIEVEMENTS;
    const router = renderAt(
      "/milestones/achievements?category=running&status=unlocked&sort=closest",
    );
    const list = await screen.findByRole("list", { name: "Achievements" });

    expect(
      within(list)
        .getAllByRole("button")
        .map((row) => row.getAttribute("aria-label")),
    ).toEqual(["Distance run, details"]);

    fireEvent.click(screen.getByRole("radio", { name: "All" }));
    await waitFor(() => {
      expect(router.state.location.search).toBe(
        "?category=running&sort=closest",
      );
    });
    fireEvent.click(
      await screen.findByRole("button", { name: "First marathon, details" }),
    );
    await waitFor(() => {
      expect(router.state.location.search).toBe(
        "?category=running&sort=closest&achievement=first-marathon",
      );
    });
    expect(
      await screen.findByRole("dialog", { name: "First marathon" }),
    ).toBeInTheDocument();
  });

  it("ignores a filter it does not know in the address", async () => {
    api.achievements = ACHIEVEMENTS;
    renderAt("/milestones/achievements?category=cooking&status=maybe&sort=up");
    const list = await screen.findByRole("list", { name: "Achievements" });

    expect(within(list).getAllByRole("button")).toHaveLength(5);
  });

  it("opens the Character page and marks it as the current page", async () => {
    api.character = CHARACTER;
    renderAt("/");

    fireEvent.click(screen.getByRole("link", { name: "Character" }));

    expect(
      await within(screen.getByRole("main")).findByRole("heading", {
        level: 1,
        name: "Character",
      }),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("heading", {
        level: 2,
        name: "Character level 12",
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Character" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });
});
