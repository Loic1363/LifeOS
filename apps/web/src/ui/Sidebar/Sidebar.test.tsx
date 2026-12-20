import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  Sidebar,
  SidebarAddItem,
  SidebarCalendarItem,
  SidebarItem,
  SidebarSection,
} from "./Sidebar";

describe("Sidebar", () => {
  it("is the main navigation, with its header and sections", () => {
    render(
      <Sidebar header={<span>LifeOS</span>}>
        <SidebarSection label="Areas">
          <SidebarItem icon={<svg />} label="Sleep" />
        </SidebarSection>
      </Sidebar>,
    );
    const navigation = screen.getByRole("navigation", { name: "Main" });
    expect(within(navigation).getByText("LifeOS")).toBeInTheDocument();
    expect(
      within(navigation).getByRole("region", { name: "Areas" }),
    ).toBeInTheDocument();
  });
});

describe("SidebarSection", () => {
  it("titles its list of items with the section label", () => {
    render(
      <SidebarSection label="Others">
        <SidebarItem icon={<svg />} label="Settings" />
        <SidebarAddItem label="Add filter" />
      </SidebarSection>,
    );
    const section = screen.getByRole("region", { name: "Others" });
    expect(
      within(section).getByRole("heading", { name: "Others" }),
    ).toBeInTheDocument();
    expect(within(section).getAllByRole("listitem")).toHaveLength(2);
  });
});

describe("SidebarSection with an action", () => {
  it("shows the action beside its heading, outside the list", () => {
    const onClick = vi.fn();
    render(
      <SidebarSection
        label="Calendars"
        action={{ label: "Add calendar", icon: <svg />, onClick }}
      >
        <SidebarItem icon={<svg />} label="My calendar" />
      </SidebarSection>,
    );
    const section = screen.getByRole("region", { name: "Calendars" });
    const action = within(section).getByRole("button", {
      name: "Add calendar",
    });

    expect(within(section).getAllByRole("listitem")).toHaveLength(1);
    expect(within(section).getByRole("list")).not.toContainElement(action);
    expect(action).toHaveAttribute("title", "Add calendar");
    fireEvent.click(action);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("has no button without an action", () => {
    render(
      <SidebarSection label="Areas">
        <SidebarItem icon={<svg />} label="Sleep" />
      </SidebarSection>,
    );

    expect(screen.getAllByRole("button")).toHaveLength(1);
  });
});

describe("SidebarItem", () => {
  it("renders an inactive button with its glyph and label", () => {
    render(<SidebarItem icon={<svg data-testid="glyph" />} label="Sleep" />);
    const item = screen.getByRole("button", { name: "Sleep" });
    expect(item).toContainElement(screen.getByTestId("glyph"));
    expect(item).not.toHaveAttribute("aria-current");
  });

  it("shows its optional count", () => {
    render(<SidebarItem icon={<svg />} label="Activity" count={12} />);
    expect(
      screen.getByRole("button", { name: /^Activity\s*12$/ }),
    ).toHaveTextContent("12");
  });

  it("marks the active item as the current page", () => {
    render(<SidebarItem icon={<svg />} label="Body" active />);
    expect(screen.getByRole("button", { name: "Body" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("renders a link when it has a destination", () => {
    render(
      <SidebarItem
        icon={<svg />}
        label="Style guide"
        href="/style-guide"
        active
      />,
    );
    const link = screen.getByRole("link", { name: "Style guide" });
    expect(link).toHaveAttribute("href", "/style-guide");
    expect(link).toHaveAttribute("aria-current", "page");
  });

  it("reports clicks", () => {
    const onClick = vi.fn();
    render(<SidebarItem icon={<svg />} label="Sleep" onClick={onClick} />);
    fireEvent.click(screen.getByRole("button", { name: "Sleep" }));
    expect(onClick).toHaveBeenCalledOnce();
  });
});

describe("SidebarAddItem", () => {
  it("renders a muted row with a plus icon and reports clicks", () => {
    const onClick = vi.fn();
    render(<SidebarAddItem label="Add area" onClick={onClick} />);
    const row = screen.getByRole("button", { name: "Add area" });
    expect(row).toHaveAttribute("data-muted", "true");
    expect(row.querySelector("svg")).not.toBeNull();
    fireEvent.click(row);
    expect(onClick).toHaveBeenCalledOnce();
  });
});

describe("SidebarCalendarItem", () => {
  function renderItem(visible: boolean) {
    const onToggle = vi.fn();
    const onEdit = vi.fn();
    const onFollow = vi.fn((event: { preventDefault: () => void }) => {
      event.preventDefault();
    });
    render(
      <ul>
        <SidebarCalendarItem
          color="drinks"
          label="Professional"
          visible={visible}
          href="/calendar"
          action={{
            label: "Edit Professional",
            icon: <svg />,
            onClick: onEdit,
          }}
          onToggle={onToggle}
          onClick={onFollow}
        />
      </ul>,
    );
    return { onToggle, onEdit, onFollow };
  }

  it("toggles the calendar from its square, a switch that says whether it shows", () => {
    const { onToggle } = renderItem(true);
    const toggle = screen.getByRole("switch", { name: "Show Professional" });

    expect(toggle).toBeChecked();
    expect(toggle.querySelector("[data-outlined]")).toHaveAttribute(
      "data-outlined",
      "false",
    );

    fireEvent.click(toggle);

    expect(onToggle).toHaveBeenCalledOnce();
  });

  it("outlines the square of a hidden calendar", () => {
    renderItem(false);
    const toggle = screen.getByRole("switch", { name: "Show Professional" });

    expect(toggle).not.toBeChecked();
    expect(toggle.querySelector("[data-outlined]")).toHaveAttribute(
      "data-outlined",
      "true",
    );
  });

  it("links its label to the calendar and offers its action apart", () => {
    const { onToggle, onEdit, onFollow } = renderItem(true);

    fireEvent.click(screen.getByRole("link", { name: "Professional" }));
    fireEvent.click(screen.getByRole("button", { name: "Edit Professional" }));

    expect(screen.getByRole("link", { name: "Professional" })).toHaveAttribute(
      "href",
      "/calendar",
    );
    expect(onFollow).toHaveBeenCalledOnce();
    expect(onEdit).toHaveBeenCalledOnce();
    expect(onToggle).not.toHaveBeenCalled();
  });

  it("has no action unless one is given", () => {
    render(
      <ul>
        <SidebarCalendarItem
          color="neutral"
          label="Belgian holidays"
          visible
          href="/calendar"
          onToggle={vi.fn()}
        />
      </ul>,
    );

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.getByRole("switch")).toBeInTheDocument();
  });
});

describe("the sidebar of a style that hides its scrollbar", () => {
  const menu = (
    <Sidebar header="Brand">
      <p>Entries</p>
    </Sidebar>
  );
  const scrollerOf = (container: HTMLElement): CSSStyleDeclaration =>
    getComputedStyle(
      within(container).getByText("Entries").parentElement ?? container,
    );

  it("draws none and still scrolls, without any room under its last entry", () => {
    const { container } = render(
      <div data-band="true" data-sidebar-scrollbar="hidden">
        {menu}
      </div>,
    );

    expect(scrollerOf(container).getPropertyValue("scrollbar-width")).toBe(
      "none",
    );
    expect(scrollerOf(container).overflowY).toBe("auto");
    expect(scrollerOf(container).paddingBottom).toBe("0px");
  });

  it("leaves the other styles their scrollbar", () => {
    const { container } = render(<div>{menu}</div>);

    expect(scrollerOf(container).getPropertyValue("scrollbar-width")).not.toBe(
      "none",
    );
  });
});
