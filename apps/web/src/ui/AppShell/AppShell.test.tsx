import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import type { ReactElement } from "react";
import { describe, expect, it } from "vitest";
import {
  NARROW_VIEWPORT_WIDTH,
  setViewportWidth,
} from "../../../test/viewport";
import { defaultScale } from "../../style";
import { AppShell } from "./AppShell";
import { useWholeMainArea } from "./whole-main-area";

const { breakpointsPx } = defaultScale;

function SampleShell({
  continuousTopBar = false,
  hidesSidebarScrollbar = false,
}: {
  continuousTopBar?: boolean;
  hidesSidebarScrollbar?: boolean;
}): ReactElement {
  return (
    <AppShell
      continuousTopBar={continuousTopBar}
      hidesSidebarScrollbar={hidesSidebarScrollbar}
      sidebar={
        <nav aria-label="Sample">
          <a href="#somewhere">Somewhere</a>
        </nav>
      }
      topBarStart={<span>Search</span>}
      topBarEnd={<span>Account</span>}
    >
      <p>Content</p>
    </AppShell>
  );
}

const openDrawer = (): void => {
  fireEvent.click(screen.getByRole("button", { name: "Open navigation" }));
};

describe("AppShell on a wide screen", () => {
  it("shows the sidebar, the top bar and the content area", () => {
    const { container } = render(<SampleShell />);
    expect(container.firstChild).toHaveAttribute("data-layout", "wide");
    expect(
      screen.getByRole("navigation", { name: "Sample" }),
    ).toBeInTheDocument();
    const topBar = screen.getByRole("banner");
    expect(within(topBar).getByText("Search")).toBeInTheDocument();
    expect(within(topBar).getByText("Account")).toBeInTheDocument();
    expect(within(screen.getByRole("main")).getByText("Content")).toBeVisible();
  });

  it("has no drawer button", () => {
    render(<SampleShell />);
    expect(
      screen.queryByRole("button", { name: "Open navigation" }),
    ).not.toBeInTheDocument();
  });

  it("stays wide at exactly the breakpoint", () => {
    setViewportWidth(breakpointsPx.narrow);
    const { container } = render(<SampleShell />);
    expect(container.firstChild).toHaveAttribute("data-layout", "wide");
  });
});

describe("the scrollbar of the sidebar", () => {
  it("is hidden only when asked for, beside the page and in the drawer", () => {
    const { container, rerender } = render(<SampleShell />);
    expect(container.firstChild).not.toHaveAttribute("data-sidebar-scrollbar");

    rerender(<SampleShell hidesSidebarScrollbar />);
    expect(container.firstChild).toHaveAttribute(
      "data-sidebar-scrollbar",
      "hidden",
    );
    cleanup();

    setViewportWidth(NARROW_VIEWPORT_WIDTH);
    const narrow = render(<SampleShell hidesSidebarScrollbar />);
    expect(narrow.container.firstChild).toHaveAttribute(
      "data-sidebar-scrollbar",
      "hidden",
    );
  });
});

describe("the continuous top bar", () => {
  it("is drawn only when asked for, and only beside the sidebar", () => {
    const { container, rerender } = render(<SampleShell />);
    expect(container.firstChild).not.toHaveAttribute("data-band");

    rerender(<SampleShell continuousTopBar />);
    expect(container.firstChild).toHaveAttribute("data-band", "true");
  });

  it("does not exist on a narrow screen", () => {
    setViewportWidth(NARROW_VIEWPORT_WIDTH);
    const { container } = render(<SampleShell continuousTopBar />);
    expect(container.firstChild).not.toHaveAttribute("data-band");
  });
});

describe("AppShell on a narrow screen", () => {
  it("is narrow just below the breakpoint", () => {
    setViewportWidth(breakpointsPx.narrow - 1);
    const { container } = render(<SampleShell />);
    expect(container.firstChild).toHaveAttribute("data-layout", "narrow");
  });

  it("hides the sidebar behind a drawer button", () => {
    setViewportWidth(NARROW_VIEWPORT_WIDTH);
    render(<SampleShell />);
    expect(
      screen.queryByRole("navigation", { name: "Sample" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Open navigation" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Content")).toBeInTheDocument();
  });

  it("opens the sidebar as a drawer", () => {
    setViewportWidth(NARROW_VIEWPORT_WIDTH);
    render(<SampleShell />);
    openDrawer();
    const drawer = screen.getByRole("dialog", { name: "Navigation" });
    expect(
      within(drawer).getByRole("navigation", { name: "Sample" }),
    ).toBeInTheDocument();
  });

  it("closes the drawer from its close button", () => {
    setViewportWidth(NARROW_VIEWPORT_WIDTH);
    render(<SampleShell />);
    openDrawer();
    fireEvent.click(screen.getByRole("button", { name: "Close navigation" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("closes the drawer when the scrim is clicked", () => {
    setViewportWidth(NARROW_VIEWPORT_WIDTH);
    render(<SampleShell />);
    openDrawer();
    fireEvent.click(screen.getByTestId("drawer-scrim"));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("closes the drawer on Escape", () => {
    setViewportWidth(NARROW_VIEWPORT_WIDTH);
    render(<SampleShell />);
    openDrawer();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("closes the drawer when a link inside it is followed", () => {
    setViewportWidth(NARROW_VIEWPORT_WIDTH);
    render(<SampleShell />);
    openDrawer();
    fireEvent.click(screen.getByRole("link", { name: "Somewhere" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});

describe("AppShell width classes", () => {
  it.each([
    [breakpointsPx.narrow - 1, "compact"],
    [breakpointsPx.split - 1, "compact"],
    [breakpointsPx.split, "split"],
    [breakpointsPx.wide - 1, "split"],
    [breakpointsPx.wide, "wide"],
    [1920, "wide"],
  ])("at %i px wide is %s", (width, widthClass) => {
    setViewportWidth(width);
    const { container } = render(<SampleShell />);
    expect(container.firstChild).toHaveAttribute("data-width", widthClass);
  });

  it("frames the content unless the page bleeds to the edges", () => {
    const framed = render(<AppShell sidebar={<nav />} />);
    expect(framed.container.firstChild).toHaveAttribute("data-bleed", "false");
    framed.unmount();

    const bleeding = render(<AppShell sidebar={<nav />} bleed />);
    expect(bleeding.container.firstChild).toHaveAttribute("data-bleed", "true");
  });

  it("bleeds while a frame inside claims the whole main area", () => {
    function ClaimingFrame(): ReactElement {
      useWholeMainArea();
      return <p>Claiming frame</p>;
    }
    function Page({ claims }: { claims: boolean }): ReactElement {
      return (
        <AppShell sidebar={<nav />}>{claims && <ClaimingFrame />}</AppShell>
      );
    }
    const page = render(<Page claims />);
    expect(page.container.firstChild).toHaveAttribute("data-bleed", "true");

    page.rerender(<Page claims={false} />);
    expect(page.container.firstChild).toHaveAttribute("data-bleed", "false");
  });

  it("lets a frame claim the main area outside any shell without effect", () => {
    function ClaimingFrame(): ReactElement {
      useWholeMainArea();
      return <p>Alone</p>;
    }
    render(<ClaimingFrame />);
    expect(screen.getByText("Alone")).toBeInTheDocument();
  });

  it("puts the content in one frame inside the content area", () => {
    render(<SampleShell />);
    const frame = screen.getByTestId("content-frame");
    expect(screen.getByRole("main")).toContainElement(frame);
    expect(within(frame).getByText("Content")).toBeInTheDocument();
  });
});
