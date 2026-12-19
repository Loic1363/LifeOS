import { MoonIcon } from "@solar-icons/react/linear/moon";
import { WidgetIcon } from "@solar-icons/react/linear/widget";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  NARROW_VIEWPORT_WIDTH,
  setViewportWidth,
} from "../../../test/viewport";
import { studioDarkColors } from "../../style/studio/studio-tokens";
import { themeRegistry } from "../../style";
import { ThemeProvider } from "../theme/ThemeProvider";
import { neighborsOf, siblingsOnPhone } from "./source-entries";
import type { PhoneTab, SourceSection } from "./source-entries";
import { listStaysOpenAt, studioSpanAt } from "./studio-span";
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
      foot={<p>Foot note</p>}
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
  it("has a title, a line under it, the path, three decorative dots and the list with the current page", () => {
    renderWindow();

    expect(
      screen.getByRole("heading", { level: 1, name: "Deep" }),
    ).toBeVisible();
    expect(screen.getByText("30 nights")).toBeVisible();
    expect(document.querySelector('[data-part="path"]')).toHaveTextContent(
      /^SleepDeep$/,
    );
    const dots = document.querySelector('[data-part="window-dots"]');
    expect(dots).toHaveAttribute("aria-hidden", "true");
    expect(dots?.children).toHaveLength(3);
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
    expect(screen.getByText("Foot note")).toBeVisible();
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
      studioDarkColors.window,
    );
    expect(scope?.style.getPropertyValue("--color-surface-raised")).toBe(
      studioDarkColors.raised,
    );
    expect(
      document.documentElement.style.getPropertyValue("--studio-color-window"),
    ).toBe("");
    expect(
      document.documentElement.style.getPropertyValue("--color-surface-raised"),
    ).toBe(dark.color.surface.raised);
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
