import { MoonIcon } from "@solar-icons/react/linear/moon";
import { WidgetIcon } from "@solar-icons/react/linear/widget";
import { fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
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
import {
  PageNavigationProvider,
  usePageNavigation,
  type PageSection,
} from "../Sidebar/page-navigation";
import { fillsWindowAt, isTightAt, studioSpanAt } from "./studio-span";
import { StudioButton } from "./StudioButton";
import { StudioPopover } from "./StudioPopover";
import { StudioScope } from "./StudioScope";
import { StudioWindow, type StudioWindowProps } from "./StudioWindow";
import { neighborsOf, siblingsOnPhone, type PhoneTab } from "./window-entries";

const SECTIONS: readonly PageSection[] = [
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

function Published(): ReactElement {
  const navigation = usePageNavigation();
  return (
    <output>
      {navigation === null
        ? "nothing"
        : [
            navigation.title,
            navigation.label,
            navigation.current,
            ...navigation.sections.map(({ key }) => key),
          ].join(" / ")}
    </output>
  );
}

function renderWindow(
  current = "deep",
  width = 0,
  sentence?: StudioWindowProps["sentence"],
) {
  if (width > 0) {
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(
      width,
    );
  }
  const onOpen = vi.fn();
  const view = render(
    <PageNavigationProvider>
      <Published />
      <StudioWindow
        area="Sleep"
        title="Deep"
        subtitle="30 nights"
        sentence={sentence}
        current={current}
        sections={SECTIONS}
        tabs={TABS}
        actions={
          <StudioButton glyph={MoonIcon} label="Act" onClick={vi.fn()} />
        }
        onOpen={onOpen}
      >
        {(span) => <p>span {span}</p>}
      </StudioWindow>
    </PageNavigationProvider>,
  );
  return { onOpen, view };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("the widths of the window", () => {
  it("give two wide columns from 1144 px on, two narrow ones from 900 px on, and one below", () => {
    expect(
      [1688, 1144, 1143, 900, 899, 508].map((width) =>
        studioSpanAt(width, false),
      ),
    ).toEqual(["wide", "wide", "regular", "regular", "single", "single"]);
    expect(studioSpanAt(1688, true)).toBe("phone");
    expect(studioSpanAt(0, false)).toBe("wide");
  });

  it("let a page fill the window while two columns fit, and ask for less when they are narrow", () => {
    const spans = ["wide", "regular", "single", "phone"] as const;

    expect(spans.map(fillsWindowAt)).toEqual([true, true, false, false]);
    expect(spans.map(isTightAt)).toEqual([false, true, false, false]);
  });
});

describe("the pages of a window", () => {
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
  it("has a title, a line under it and the path, and leaves its pages to the sidebar", () => {
    renderWindow();

    expect(
      screen.getByRole("heading", { level: 1, name: "Deep" }),
    ).toBeVisible();
    expect(screen.getByText("30 nights")).toBeVisible();
    expect(document.querySelector('[data-part="path"]')).toHaveTextContent(
      /^SleepDeep$/,
    );
    expect(screen.getByText("span wide")).toBeVisible();
    expect(screen.queryByRole("navigation")).toBeNull();
    expect(screen.queryByRole("link")).toBeNull();
    expect(
      screen
        .getAllByRole("button")
        .map((button) => button.getAttribute("aria-label")),
    ).toEqual(["Previous page: All", "Next page: Light", "Act"]);
    expect(screen.getByRole("status")).toHaveTextContent(
      "Sleep / Sleep pages / deep / first / stages",
    );
  });

  it("has a sentence in its header, after the title and the line beside it, when it is given one", () => {
    const { view } = renderWindow();
    expect(
      view.container.querySelector("header")?.lastElementChild,
    ).toHaveTextContent("30 nights");
    view.unmount();

    const { view: withSentence } = renderWindow("deep", 0, (span) => (
      <p>You slept well, {span}</p>
    ));
    const header = withSentence.container.querySelector("header");
    expect(header?.firstElementChild).toHaveTextContent("Deep");
    expect(header?.lastElementChild).toHaveTextContent("You slept well, wide");
  });

  it("takes its pages back from the sidebar when it closes", () => {
    const { view } = renderWindow();
    view.rerender(
      <PageNavigationProvider>
        <Published />
      </PageNavigationProvider>,
    );

    expect(screen.getByRole("status")).toHaveTextContent("nothing");
  });

  it("opens a page from the two steps", () => {
    const { onOpen } = renderWindow();

    fireEvent.click(screen.getByRole("button", { name: "Previous page: All" }));
    fireEvent.click(screen.getByRole("button", { name: "Next page: Light" }));
    expect(onOpen.mock.calls).toEqual([["all"], ["light"]]);
  });

  it("has no step before the first page", () => {
    renderWindow("all");

    expect(
      screen.getByRole("button", { name: "No previous page" }),
    ).toBeDisabled();
  });

  it("follows its own width", () => {
    renderWindow("deep", 868);

    expect(screen.getByText("span single")).toBeVisible();
  });

  it("has a bar of named tabs on the phone, the pages of the open section, and the whole list in a sheet", () => {
    setViewportWidth(NARROW_VIEWPORT_WIDTH);
    const { onOpen } = renderWindow();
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
    expect(
      within(sheet)
        .getAllByRole("link")
        .map((link) => [link.textContent, link.getAttribute("aria-current")]),
    ).toEqual([
      ["All", null],
      ["Deep 1 h", "page"],
      ["Light 4 h", null],
    ]);
    fireEvent.click(screen.getByTestId("sheet-backdrop"));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("status")).toHaveTextContent("nothing");
  });

  it("folds a section of the sheet, and closes the sheet on a choice and on Escape", () => {
    setViewportWidth(NARROW_VIEWPORT_WIDTH);
    const { onOpen } = renderWindow();
    const button = screen.getByRole("button", { name: "Show the page list" });
    button.focus();
    fireEvent.click(button);
    const heading = screen.getByRole("button", { name: "Stages" });

    fireEvent.click(heading);
    expect(heading).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("link", { name: "Deep 1 h" })).toBeNull();
    fireEvent.click(heading);
    fireEvent.click(screen.getByRole("link", { name: "Light 4 h" }));
    expect(onOpen).toHaveBeenCalledWith("light");
    expect(screen.queryByRole("dialog")).toBeNull();

    fireEvent.click(button);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(button).toHaveFocus();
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
