import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Brand } from "./Brand/Brand";
import { DeltaBadge } from "./DeltaBadge/DeltaBadge";
import { EmptySurface } from "./EmptySurface/EmptySurface";
import { KpiStrip } from "./KpiStrip/KpiStrip";
import { LinkButton } from "./LinkButton/LinkButton";
import { PageHeader } from "./PageHeader/PageHeader";
import { RecordList } from "./RecordList/RecordList";
import { SidebarItem, SidebarSection } from "./Sidebar/Sidebar";
import { StatePanel } from "./StatePanel/StatePanel";
import { TextField } from "./TextField/TextField";

describe("DeltaBadge", () => {
  it("carries its direction and the arrow of that direction", () => {
    render(<DeltaBadge delta={{ direction: "positive", label: "+12 %" }} />);
    const badge = screen.getByText("+12 %");
    expect(badge).toHaveAttribute("data-direction", "positive");
    expect(badge).toHaveAttribute("data-trend", "up");
    expect(badge.querySelector("svg")).not.toBeNull();
  });

  it("can point against its direction, or carry no arrow", () => {
    render(
      <>
        <DeltaBadge
          delta={{ direction: "positive", label: "−2.1 units", trend: "down" }}
        />
        <DeltaBadge
          delta={{ direction: "neutral", label: "No change", trend: "none" }}
        />
      </>,
    );
    expect(screen.getByText("−2.1 units")).toHaveAttribute(
      "data-trend",
      "down",
    );
    expect(screen.getByText("No change").querySelector("svg")).toBeNull();
  });
});

describe("KpiStrip", () => {
  it("lists its figures with their unit, badge and comparison", () => {
    render(
      <KpiStrip
        label="This week against last week"
        items={[
          {
            label: "Alcohol",
            value: "8.6",
            unit: "units",
            delta: {
              direction: "positive",
              label: "−2.1 units",
              trend: "down",
            },
            comparison: "10.7 units last week",
          },
          {
            label: "Drinks energy",
            value: "1,760",
            unit: "kcal",
            secondary: "· 0.23 kg",
          },
          { label: "Logged days", value: "4" },
        ]}
      />,
    );
    const strip = screen.getByLabelText("This week against last week");
    expect(within(strip).getAllByRole("term")).toHaveLength(3);
    expect(within(strip).getByText("8.6")).toBeInTheDocument();
    expect(within(strip).getByText("−2.1 units")).toHaveAttribute(
      "data-direction",
      "positive",
    );
    expect(within(strip).getByText("10.7 units last week")).toBeInTheDocument();
    expect(within(strip).getByText("· 0.23 kg")).toBeInTheDocument();
  });
});

describe("LinkButton", () => {
  it("is a button that reads as a link and reports clicks", () => {
    const onClick = vi.fn();
    render(<LinkButton onClick={onClick}>Edit goals</LinkButton>);
    const button = screen.getByRole("button", { name: "Edit goals" });
    expect(button).toHaveAttribute("type", "button");
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
  });
});

describe("PageHeader", () => {
  it("titles the page and holds its figure and its actions", () => {
    render(
      <PageHeader
        icon={<svg data-testid="glyph" />}
        title="Body"
        actions={<button>Edit goals</button>}
      >
        <span>97.2 kg</span>
      </PageHeader>,
    );
    const header = screen.getByTestId("page-header");
    expect(
      within(header).getByRole("heading", { level: 1, name: "Body" }),
    ).toBeInTheDocument();
    expect(within(header).getByTestId("glyph")).toBeInTheDocument();
    expect(within(header).getByText("97.2 kg")).toBeInTheDocument();
    expect(
      within(header).getByRole("button", { name: "Edit goals" }),
    ).toBeInTheDocument();
  });

  it("is a title alone when it is given nothing else", () => {
    render(<PageHeader title="Sleep" />);
    expect(screen.getByTestId("page-header").children).toHaveLength(1);
  });
});

describe("EmptySurface", () => {
  it("shows a short message in one of three heights", () => {
    render(<EmptySurface message="Garmin data comes later" size="lg" />);
    const message = screen.getByText("Garmin data comes later");
    expect(message.parentElement).toHaveAttribute("data-size", "lg");
  });
});

describe("RecordList", () => {
  it("lists records with their lead, title and detail", () => {
    render(
      <RecordList
        label="Outings"
        items={[
          {
            key: "2026-11-07",
            lead: "Sat 7 Nov",
            title: "Birthday",
            detail: "22:00–02:30",
          },
          { key: "2026-10-30", lead: "Fri 30 Oct", title: "Concert" },
        ]}
      />,
    );
    const rows = within(
      screen.getByRole("list", { name: "Outings" }),
    ).getAllByRole("listitem");
    expect(rows.map((row) => row.textContent)).toEqual([
      "Sat 7 NovBirthday22:00–02:30",
      "Fri 30 OctConcert",
    ]);
  });
});

describe("Brand", () => {
  it("is plain text without a destination", () => {
    render(<Brand name="LifeOS" />);
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.getByText("LifeOS")).toBeInTheDocument();
  });

  it("links to its destination and reports clicks", () => {
    const onClick = vi.fn((event: { preventDefault: () => void }) => {
      event.preventDefault();
    });
    render(<Brand name="LifeOS" href="/" onClick={onClick} />);
    const link = screen.getByRole("link", { name: "LifeOS" });
    expect(link).toHaveAttribute("href", "/");
    fireEvent.click(link);
    expect(onClick).toHaveBeenCalledOnce();
  });
});

describe("SidebarSection without a label", () => {
  it("is a plain list of items", () => {
    render(
      <SidebarSection>
        <SidebarItem icon={<svg />} label="Today" href="/" active />
      </SidebarSection>,
    );
    expect(screen.queryByRole("region")).toBeNull();
    expect(screen.queryByRole("heading")).toBeNull();
    expect(
      within(screen.getByRole("list")).getByRole("link", { name: "Today" }),
    ).toHaveAttribute("aria-current", "page");
  });
});

describe("TextField for a date", () => {
  it("is a date input that reports the chosen day", () => {
    const onChange = vi.fn();
    render(
      <TextField
        label="Start date"
        type="date"
        value="2026-09-07"
        onChange={onChange}
      />,
    );
    const field = screen.getByLabelText("Start date");
    expect(field).toHaveAttribute("type", "date");
    fireEvent.change(field, { target: { value: "2026-09-14" } });
    expect(onChange).toHaveBeenCalledWith("2026-09-14");
  });
});

describe("KpiStrip tones", () => {
  it("colours a value by its tone", () => {
    render(
      <KpiStrip
        label="Week"
        items={[
          {
            label: "Weight change",
            value: "−1.4",
            unit: "kg",
            tone: "positive",
          },
          { label: "Alcohol", value: "3.9", unit: "units" },
        ]}
      />,
    );
    expect(screen.getByText("−1.4")).toHaveAttribute("data-tone", "positive");
    expect(screen.getByText("3.9")).not.toHaveAttribute("data-tone");
  });
});

describe("StatePanel", () => {
  it("shows the ghost, a title, a message and its actions", () => {
    render(
      <StatePanel
        title="Page not found"
        message="There is nothing at this address."
        actions={<button type="button">Go to Today</button>}
      />,
    );
    const panel = screen.getByRole("region", { name: "Page not found" });
    expect(panel.querySelector("svg")).not.toBeNull();
    expect(
      within(panel).getByText("There is nothing at this address."),
    ).toBeInTheDocument();
    expect(
      within(panel).getByRole("button", { name: "Go to Today" }),
    ).toBeInTheDocument();
    expect(within(panel).queryByText("Technical details")).toBeNull();
  });

  it("folds the technical details away", () => {
    render(
      <StatePanel
        title="Something went wrong"
        message="LifeOS hit an unexpected error."
        details="TypeError: boom"
      />,
    );
    const details = screen.getByText("Technical details").closest("details");
    expect(details).not.toHaveAttribute("open");
    expect(
      within(details as HTMLElement).getByText("TypeError: boom"),
    ).toBeInTheDocument();
  });
});
