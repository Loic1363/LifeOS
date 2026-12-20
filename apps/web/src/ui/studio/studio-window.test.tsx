import { MoonIcon } from "@solar-icons/react/linear/moon";
import { WidgetIcon } from "@solar-icons/react/linear/widget";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  NARROW_VIEWPORT_WIDTH,
  setViewportWidth,
} from "../../../test/viewport";
import {
  studioDarkColors,
  studioWideDarkColors,
} from "../../style/studio/studio-tokens";
import { themeRegistry } from "../../style";
import { ThemeProvider } from "../theme/ThemeProvider";
import { neighborsOf, siblingsOnPhone } from "./source-entries";
import type { PhoneTab, SourceSection } from "./source-entries";
import {
  fillsWindowAt,
  isTightAt,
  listStaysOpenAt,
  studioSpanAt,
} from "./studio-span";
import { StudioButton } from "./StudioButton";
import { StudioPopover } from "./StudioPopover";
import { StudioScope } from "./StudioScope";
import { StudioWindow } from "./StudioWindow";

const SECTIONS: readonly SourceSection[] = [
  {
    key: "first",
    label: null,
    entries: [{ key: "all", label: "All", href: "/x", glyph: WidgetIcon }],
  },
  {
    key: "stages",
    label: "Stages",
    entries: [
      { key: "deep", label: "Deep", href: "/x?view=deep", value: "1 h" },
      { key: "light", label: "Light", href: "/x?view=light", value: "4 h" },
    ],
  },
];

const TABS: readonly PhoneTab[] = [
  { key: "all", label: "All", glyph: WidgetIcon, entries: ["all"] },
  {
    key: "stages",
    label: "Stages",
    glyph: MoonIcon,
    entries: ["deep", "light"],
  },
];

function renderWindow(current = "deep", width = 0) {
  if (width > 0) {
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(
      width,
    );
  }
  const onOpen = vi.fn();
  render(
    <StudioWindow
      area="Sleep"
      title="Deep"
      subtitle="30 nights"
      current={current}
      sections={SECTIONS}
      tabs={TABS}
      actions={<StudioButton glyph={MoonIcon} label="Act" onClick={vi.fn()} />}
      onOpen={onOpen}
    >
      {(span) => <p>span {span}</p>}
    </StudioWindow>,
  );
  return onOpen;
}

const list = () => screen.queryByRole("navigation", { name: "Sleep pages" });

afterEach(() => {
  vi.restoreAllMocks();
});

describe("the widths of the window", () => {
  it("keep the list beside the page from 1140 px on, and fold it below", () => {
    expect(
      [1660, 1400, 1399, 1140, 1139, 900, 899, 508].map((width) =>
        studioSpanAt(width, false),
      ),
    ).toEqual([
      "wide",
      "wide",
      "regular",
      "regular",
      "folded",
      "folded",
      "single",
      "single",
    ]);
    expect(studioSpanAt(1660, true)).toBe("phone");
    expect(studioSpanAt(0, false)).toBe("wide");
    expect(
      (["wide", "regular", "folded", "single", "phone"] as const).map(
        listStaysOpenAt,
      ),
    ).toEqual([true, true, false, false, false]);
  });

  it("let a page fill the window while two columns fit, and ask for less when they are narrow", () => {
    const spans = ["wide", "regular", "folded", "single", "phone"] as const;

    expect(spans.map(fillsWindowAt)).toEqual([true, true, true, false, false]);
    expect(spans.map(isTightAt)).toEqual([false, true, true, false, false]);
  });
});

describe("the entries of the list", () => {
  const entries = SECTIONS.flatMap((section) => section.entries);

  it("have neighbours, none before the first nor after the last", () => {
    expect(neighborsOf(entries, "deep").previous?.key).toBe("all");
    expect(neighborsOf(entries, "deep").next?.key).toBe("light");
    expect(neighborsOf(entries, "all").previous).toBeNull();
    expect(neighborsOf(entries, "light").next).toBeNull();
    expect(neighborsOf(entries, "lost")).toEqual({
      previous: null,
      next: null,
    });
  });

  it("have siblings on the phone when their tab holds several", () => {
    expect(
      siblingsOnPhone(TABS, entries, "light").map(({ key }) => key),
    ).toEqual(["deep", "light"]);
    expect(siblingsOnPhone(TABS, entries, "all")).toEqual([]);
    expect(siblingsOnPhone(TABS, entries, "lost")).toEqual([]);
  });
});

describe("the Studio window", () => {
  it("has a title, a line under it, the path and the list with the current page, and nothing under the list", () => {
    renderWindow();

    expect(
      screen.getByRole("heading", { level: 1, name: "Deep" }),
    ).toBeVisible();
    expect(screen.getByText("30 nights")).toBeVisible();
    expect(document.querySelector('[data-part="path"]')).toHaveTextContent(
      /^SleepDeep$/,
    );
    expect(document.querySelector('[data-part="window-dots"]')).toBeNull();
    expect(list()?.parentElement?.children).toHaveLength(1);
    const links = within(list() ?? document.body).getAllByRole("link");
    expect(links.map((link) => link.textContent)).toEqual([
      "All",
      "Deep 1 h",
      "Light 4 h",
    ]);
    expect(links.map((link) => link.getAttribute("aria-current"))).toEqual([
      null,
      "page",
      null,
    ]);
    expect(screen.getByText("span wide")).toBeVisible();
  });

  it("opens a page from the list and from the two steps, and leaves a modified click to the browser", () => {
    const onOpen = renderWindow();

    fireEvent.click(screen.getByRole("link", { name: "Light 4 h" }));
    fireEvent.click(screen.getByRole("button", { name: "Previous page: All" }));
    fireEvent.click(screen.getByRole("button", { name: "Next page: Light" }));
    expect(onOpen.mock.calls).toEqual([["light"], ["all"], ["light"]]);

    fireEvent.click(screen.getByRole("link", { name: "All" }), {
      ctrlKey: true,
    });
    expect(onOpen).toHaveBeenCalledTimes(3);
  });

  it("has no step before the first page", () => {
    renderWindow("all");

    expect(
      screen.getByRole("button", { name: "No previous page" }),
    ).toBeDisabled();
  });

  it("folds a section and unfolds it", () => {
    renderWindow();
    const heading = screen.getByRole("button", { name: "Stages" });

    expect(heading).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(heading);
    expect(heading).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("link", { name: "Deep 1 h" })).toBeNull();
    fireEvent.click(heading);
    expect(screen.getByRole("link", { name: "Deep 1 h" })).toBeVisible();
  });

  it("hides the list beside the page and shows it again", () => {
    renderWindow();

    fireEvent.click(screen.getByRole("button", { name: "Hide the page list" }));
    expect(list()).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Show the page list" }));
    expect(list()).toBeVisible();
  });

  it("keeps the list behind its button when the width is short, and closes it on a choice, on Escape and outside", () => {
    const onOpen = renderWindow("deep", 868);
    const button = screen.getByRole("button", { name: "Show the page list" });
    const open = (): HTMLElement => {
      button.focus();
      fireEvent.click(button);
      return screen.getByRole("dialog", { name: "Sleep pages" });
    };

    expect(screen.getByText("span single")).toBeVisible();
    expect(list()).toBeNull();

    const drawer = open();
    expect(drawer).toContainElement(document.activeElement as HTMLElement);
    const links = within(drawer).getAllByRole("link");
    links.at(-1)?.focus();
    fireEvent.keyDown(document.activeElement ?? drawer, { key: "Tab" });
    expect(document.activeElement).toBe(links[0]);
    fireEvent.click(links[2] ?? drawer);
    expect(onOpen).toHaveBeenCalledWith("light");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(button);

    open();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();

    open();
    fireEvent.click(screen.getByTestId("source-list-scrim"));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("has a bar of named tabs on the phone, the pages of the open section, and the whole list in a sheet", () => {
    setViewportWidth(NARROW_VIEWPORT_WIDTH);
    const onOpen = renderWindow();
    const bar = screen.getByRole("navigation", { name: "Sleep sections" });
    const siblings = screen.getByRole("navigation", {
      name: "Pages of this section",
    });

    expect(screen.getByText("span phone")).toBeVisible();
    expect(
      within(bar)
        .getAllByRole("link")
        .map((tab) => [tab.textContent, tab.getAttribute("aria-current")]),
    ).toEqual([
      ["All", null],
      ["Stages", "page"],
    ]);
    expect(
      within(siblings)
        .getAllByRole("link")
        .map((link) => link.textContent),
    ).toEqual(["Deep", "Light"]);
    fireEvent.click(within(siblings).getByRole("link", { name: "Light" }));
    expect(onOpen).toHaveBeenCalledWith("light");

    fireEvent.click(screen.getByRole("button", { name: "Show the page list" }));
    const sheet = screen.getByRole("dialog", { name: "Sleep pages" });
    expect(within(sheet).getAllByRole("link")).toHaveLength(3);
    fireEvent.click(screen.getByTestId("sheet-backdrop"));
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

describe("the Studio scope", () => {
  it("gives its content the Studio tokens of the active theme, and only there", () => {
    const dark = themeRegistry.resolve("default-dark");
    render(
      <ThemeProvider theme={dark}>
        <StudioScope>
          <p>inside</p>
        </StudioScope>
      </ThemeProvider>,
    );
    const scope = screen.getByText("inside").parentElement;

    expect(scope?.style.getPropertyValue("--studio-color-window")).toBe(
      studioWideDarkColors.window,
    );
    expect(scope?.style.getPropertyValue("--color-surface-raised")).toBe(
      studioWideDarkColors.raised,
    );
    expect(
      document.documentElement.style.getPropertyValue("--studio-color-window"),
    ).toBe("");
    expect(
      document.documentElement.style.getPropertyValue("--color-surface-raised"),
    ).toBe(dark.color.surface.raised);
  });
});

describe("the Studio scope on the phone", () => {
  it("keeps the colors of the phone", () => {
    setViewportWidth(NARROW_VIEWPORT_WIDTH);
    render(
      <ThemeProvider theme={themeRegistry.resolve("default-dark")}>
        <StudioScope>
          <p>inside</p>
        </StudioScope>
      </ThemeProvider>,
    );

    expect(
      screen
        .getByText("inside")
        .parentElement?.style.getPropertyValue("--studio-color-window"),
    ).toBe(studioDarkColors.window);
  });
});

describe("the button of the list", () => {
  it("sits on the row of the first entry, and in the toolbar once the list is hidden", () => {
    renderWindow();
    const toolbar = screen.getByRole("group", { name: "Sleep" });
    const hide = screen.getByRole("button", { name: "Hide the page list" });

    expect(hide.closest("li")).toContainElement(
      screen.getByRole("link", { name: "All" }),
    );
    expect(toolbar).not.toContainElement(hide);

    fireEvent.click(hide);
    const show = screen.getByRole("button", { name: "Show the page list" });
    expect(toolbar).toContainElement(show);
    expect(show).toHaveFocus();

    fireEvent.click(show);
    expect(
      screen.getByRole("button", { name: "Hide the page list" }),
    ).toHaveFocus();
  });

  it("closes the folded list from inside it", () => {
    renderWindow("deep", 1000);
    fireEvent.click(screen.getByRole("button", { name: "Show the page list" }));
    const drawer = screen.getByRole("dialog", { name: "Sleep pages" });

    fireEvent.click(
      within(drawer).getByRole("button", { name: "Hide the page list" }),
    );
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

describe("the list revealed by the pointer", () => {
  const LIST_WIDTH = 256;
  const studio = (): HTMLElement =>
    document.querySelector<HTMLElement>('[data-style="studio"]') ??
    document.body;
  const pointAt = (clientX: number, pointerType = "mouse"): void => {
    fireEvent.pointerMove(studio(), { clientX, pointerType, buttons: 0 });
  };
  const wait = (milliseconds: number): void => {
    act(() => {
      vi.advanceTimersByTime(milliseconds);
    });
  };
  const revealed = (): boolean =>
    document.querySelector<HTMLElement>('[data-part="revealed-list"]')?.dataset[
      "revealed"
    ] === "true";
  const hideList = (): void => {
    fireEvent.click(screen.getByRole("button", { name: "Hide the page list" }));
  };
  const reveal = (): void => {
    pointAt(5);
    wait(150);
    expect(revealed()).toBe(true);
  };

  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(
      LIST_WIDTH,
    );
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("comes after 150 ms at the left edge, and not before", () => {
    renderWindow();
    hideList();
    expect(list()).toBeNull();

    pointAt(13);
    wait(500);
    expect(revealed()).toBe(false);
    pointAt(11);
    wait(100);
    pointAt(4);
    wait(49);
    expect(revealed()).toBe(false);
    wait(1);
    expect(revealed()).toBe(true);
    expect(list()).toBeVisible();
  });

  it("does not come when the pointer only crosses the edge, presses a button, or is a finger", () => {
    renderWindow();
    hideList();

    pointAt(5);
    wait(100);
    pointAt(60);
    wait(500);
    expect(revealed()).toBe(false);
    pointAt(5);
    fireEvent.pointerLeave(studio());
    wait(500);
    expect(revealed()).toBe(false);
    pointAt(5, "touch");
    wait(500);
    expect(revealed()).toBe(false);
    fireEvent.pointerMove(studio(), {
      clientX: 5,
      pointerType: "mouse",
      buttons: 1,
    });
    wait(500);
    expect(revealed()).toBe(false);
  });

  it("goes 300 ms after the pointer leaves it, unless the pointer returns", () => {
    renderWindow();
    hideList();
    reveal();

    pointAt(LIST_WIDTH - 1);
    wait(1000);
    expect(revealed()).toBe(true);
    pointAt(400);
    wait(200);
    pointAt(100);
    wait(1000);
    expect(revealed()).toBe(true);
    pointAt(400);
    wait(299);
    expect(revealed()).toBe(true);
    wait(1);
    expect(revealed()).toBe(false);

    reveal();
    fireEvent.pointerLeave(studio());
    wait(300);
    expect(revealed()).toBe(false);
  });

  it("stays while the focus is inside, and goes once the focus has left too", () => {
    renderWindow();
    hideList();
    reveal();
    act(() => {
      screen.getByRole("link", { name: "Deep 1 h" }).focus();
    });

    pointAt(400);
    wait(1000);
    expect(revealed()).toBe(true);
    act(() => {
      screen.getByRole("button", { name: "Act" }).focus();
    });
    wait(300);
    expect(revealed()).toBe(false);
  });

  it("closes on Escape and gives the focus back to the button", () => {
    renderWindow();
    hideList();
    reveal();
    const link = screen.getByRole("link", { name: "Deep 1 h" });
    act(() => {
      link.focus();
    });

    fireEvent.keyDown(link, { key: "Escape" });
    expect(revealed()).toBe(false);
    expect(
      screen.getByRole("button", { name: "Show the page list" }),
    ).toHaveFocus();
  });

  it("closes when an entry is chosen", () => {
    const onOpen = renderWindow();
    hideList();
    reveal();

    fireEvent.click(screen.getByRole("link", { name: "Light 4 h" }));
    expect(onOpen).toHaveBeenCalledWith("light");
    expect(revealed()).toBe(false);
    wait(1000);
    expect(revealed()).toBe(false);
  });

  it("stays beside the page when its button is pressed", () => {
    renderWindow();
    hideList();
    reveal();

    fireEvent.click(
      screen.getByRole("button", { name: "Keep the page list open" }),
    );
    expect(document.querySelector('[data-part="revealed-list"]')).toBeNull();
    expect(studio()).toHaveAttribute("data-list", "beside");
    expect(
      screen.getByRole("button", { name: "Hide the page list" }),
    ).toHaveFocus();
    pointAt(400);
    wait(1000);
    expect(list()).toBeVisible();
  });

  it("also comes where the list is folded, and goes with its button", () => {
    renderWindow("deep", 1000);
    reveal();
    fireEvent.click(screen.getByRole("button", { name: "Hide the page list" }));
    expect(revealed()).toBe(false);
  });

  it("does not exist on the phone", () => {
    setViewportWidth(NARROW_VIEWPORT_WIDTH);
    renderWindow();

    pointAt(5);
    wait(1000);
    expect(document.querySelector('[data-part="revealed-list"]')).toBeNull();
  });
});

describe("the popover of a toolbar button", () => {
  it("takes the focus and closes on Escape and on a click outside", () => {
    const onClose = vi.fn();
    render(
      <StudioPopover label="Pick" onClose={onClose}>
        <input aria-label="Day" />
      </StudioPopover>,
    );

    expect(screen.getByRole("dialog", { name: "Pick" })).toBeVisible();
    expect(screen.getByLabelText("Day")).toHaveFocus();
    fireEvent.keyDown(document, { key: "Escape" });
    fireEvent.click(screen.getByTestId("popover-outside"));
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
