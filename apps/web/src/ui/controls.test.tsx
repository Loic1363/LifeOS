import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { areaNames } from "../style";
import { AreaMarker } from "./AreaMarker/AreaMarker";
import { Brand } from "./Brand/Brand";
import { ColorSwatches } from "./ColorSwatches/ColorSwatches";
import { PillMenu } from "./PillMenu/PillMenu";
import { PillGroup, PillLabel, PillSelect } from "./PillSelect/PillSelect";
import { SearchField } from "./SearchField/SearchField";
import { SegmentedControl } from "./SegmentedControl/SegmentedControl";
import { Switch } from "./Switch/Switch";
import { UserChip } from "./UserChip/UserChip";

describe("PillSelect", () => {
  it("shows its value, its icon and a chevron", () => {
    render(
      <PillSelect
        icon={<svg data-testid="lead" />}
        value="This week"
        label="Range"
        onClick={vi.fn()}
      />,
    );
    const pill = screen.getByRole("button", { name: "Range: This week" });
    expect(pill).toHaveTextContent("This week");
    expect(pill).toContainElement(screen.getByTestId("lead"));
    expect(pill.querySelectorAll("svg")).toHaveLength(2);
  });

  it("reports clicks", () => {
    const onClick = vi.fn();
    render(<PillSelect value="Today" label="Day" onClick={onClick} />);
    fireEvent.click(screen.getByRole("button", { name: "Day: Today" }));
    expect(onClick).toHaveBeenCalledOnce();
  });
});

describe("PillGroup", () => {
  it("joins its pills in one named group", () => {
    render(
      <PillGroup label="Period">
        <PillSelect value="This week" label="Range" onClick={vi.fn()} />
        <PillSelect value="9 Nov - 15 Nov" label="Dates" onClick={vi.fn()} />
      </PillGroup>,
    );
    const group = screen.getByRole("group", { name: "Period" });
    expect(within(group).getAllByRole("button")).toHaveLength(2);
  });
});

describe("SegmentedControl", () => {
  const options = [
    { value: "week", label: "Week" },
    { value: "month", label: "Month" },
    { value: "year", label: "Year" },
  ] as const;

  it("checks only the selected option", () => {
    render(
      <SegmentedControl
        options={options}
        value="month"
        label="Period"
        onChange={vi.fn()}
      />,
    );
    const group = screen.getByRole("radiogroup", { name: "Period" });
    expect(within(group).getAllByRole("radio")).toHaveLength(3);
    expect(screen.getByRole("radio", { name: "Month" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "Week" })).not.toBeChecked();
    expect(screen.getByRole("radio", { name: "Year" })).not.toBeChecked();
  });

  it("reports the chosen value", () => {
    const onChange = vi.fn();
    render(
      <SegmentedControl
        options={options}
        value="week"
        label="Period"
        onChange={onChange}
      />,
    );
    fireEvent.click(screen.getByRole("radio", { name: "Year" }));
    expect(onChange).toHaveBeenCalledExactlyOnceWith("year");
  });
});

describe("SearchField", () => {
  it("shows its value and placeholder", () => {
    render(
      <SearchField
        value="sleep"
        label="Search"
        placeholder="Search anything…"
        onChange={vi.fn()}
      />,
    );
    const input = screen.getByRole("searchbox", { name: "Search" });
    expect(input).toHaveValue("sleep");
    expect(input).toHaveAttribute("placeholder", "Search anything…");
  });

  it("reports what is typed", () => {
    const onChange = vi.fn();
    render(<SearchField value="" label="Search" onChange={onChange} />);
    fireEvent.change(screen.getByRole("searchbox", { name: "Search" }), {
      target: { value: "run" },
    });
    expect(onChange).toHaveBeenCalledExactlyOnceWith("run");
  });
});

describe("UserChip", () => {
  it("shows the name and its initial, and reports clicks", () => {
    const onClick = vi.fn();
    render(<UserChip name="Loïc" onClick={onClick} />);
    const chip = screen.getByRole("button", { name: "Account: Loïc" });
    expect(chip).toHaveTextContent("LLoïc");
    fireEvent.click(chip);
    expect(onClick).toHaveBeenCalledOnce();
  });
});

describe("AreaMarker", () => {
  it.each(areaNames)("is a small square for the %s area", (area) => {
    const { container } = render(<AreaMarker area={area} />);
    const marker = container.querySelector(`[data-area="${area}"]`);
    expect(marker).toHaveAttribute("aria-hidden", "true");
    expect(marker).toHaveAttribute("data-size", "sm");
    expect(marker?.querySelector("svg")).toBeNull();
  });

  it("has a neutral grey variant for sections without an area", () => {
    const { container } = render(<AreaMarker area="neutral" size="md" />);
    const marker = container.querySelector('[data-area="neutral"]');
    expect(marker).toHaveAttribute("data-size", "md");
  });

  it("becomes a named image when it has a label", () => {
    render(<AreaMarker area="sleep" label="Sleep" />);
    expect(screen.getByRole("img", { name: "Sleep" })).toHaveAttribute(
      "data-area",
      "sleep",
    );
  });
});

describe("Brand", () => {
  it("pairs a mark with the product name", () => {
    const { container } = render(<Brand name="LifeOS" />);
    expect(screen.getByText("LifeOS")).toBeInTheDocument();
    expect(container.querySelector("svg")).not.toBeNull();
  });
});

describe("PillMenu", () => {
  const VIEWS = [
    { value: "day", label: "Day" },
    { value: "week", label: "Week" },
    { value: "month", label: "Month" },
  ] as const;

  function renderMenu(onChange = vi.fn()) {
    render(
      <PillMenu
        label="View"
        value="week"
        options={VIEWS}
        onChange={onChange}
      />,
    );
    return onChange;
  }

  it("shows the chosen option and stays closed", () => {
    renderMenu();

    expect(screen.getByRole("button", { name: "View: Week" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("opens on the chosen option and reports another choice", () => {
    const onChange = renderMenu();

    fireEvent.click(screen.getByRole("button", { name: "View: Week" }));

    expect(screen.getByRole("option", { name: "Week" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByRole("option", { name: "Week" })).toHaveFocus();

    fireEvent.click(screen.getByRole("option", { name: "Month" }));

    expect(onChange).toHaveBeenCalledWith("month");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "View: Week" })).toHaveFocus();
  });

  it("does not report the option that is already chosen", () => {
    const onChange = renderMenu();

    fireEvent.click(screen.getByRole("button", { name: "View: Week" }));
    fireEvent.click(screen.getByRole("option", { name: "Week" }));

    expect(onChange).not.toHaveBeenCalled();
  });

  it("moves through the options with the arrows and closes with Escape", () => {
    renderMenu();
    fireEvent.click(screen.getByRole("button", { name: "View: Week" }));
    const list = screen.getByRole("listbox", { name: "View" });

    fireEvent.keyDown(list, { key: "ArrowDown" });
    expect(screen.getByRole("option", { name: "Month" })).toHaveFocus();
    fireEvent.keyDown(list, { key: "ArrowDown" });
    expect(screen.getByRole("option", { name: "Day" })).toHaveFocus();
    fireEvent.keyDown(list, { key: "ArrowUp" });
    expect(screen.getByRole("option", { name: "Month" })).toHaveFocus();

    fireEvent.keyDown(list, { key: "Escape" });

    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "View: Week" })).toHaveFocus();
  });

  it("closes when pressed outside", () => {
    renderMenu();
    fireEvent.click(screen.getByRole("button", { name: "View: Week" }));

    fireEvent.pointerDown(document.body);

    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });
});

describe("ColorSwatches", () => {
  const COLORS = [
    { value: "sleep", label: "Violet" },
    { value: "drinks", label: "Blue" },
    { value: "neutral", label: "Grey" },
  ] as const;

  it("offers each colour by name and marks the chosen one", () => {
    const onChange = vi.fn();
    render(
      <ColorSwatches
        label="Colour"
        options={COLORS}
        value="drinks"
        onChange={onChange}
      />,
    );
    const group = screen.getByRole("radiogroup", { name: "Colour" });

    expect(within(group).getAllByRole("radio")).toHaveLength(3);
    expect(within(group).getByRole("radio", { name: "Blue" })).toBeChecked();

    fireEvent.click(within(group).getByRole("radio", { name: "Grey" }));

    expect(onChange).toHaveBeenCalledWith("neutral");
  });
});

describe("AreaMarker outline", () => {
  it("is solid unless it is outlined", () => {
    const { container } = render(
      <>
        <AreaMarker area="sleep" />
        <AreaMarker area="sleep" outlined />
      </>,
    );
    const [solid, outlined] = [...container.querySelectorAll("span")];

    expect(solid).toHaveAttribute("data-outlined", "false");
    expect(outlined).toHaveAttribute("data-outlined", "true");
  });
});

describe("PillLabel", () => {
  it("shows a text inside a pill group without being a button", () => {
    render(
      <PillGroup label="Period">
        <PillLabel text="9 – 15 Nov 2026" />
      </PillGroup>,
    );
    const group = screen.getByRole("group", { name: "Period" });

    expect(group).toHaveTextContent("9 – 15 Nov 2026");
    expect(within(group).queryByRole("button")).not.toBeInTheDocument();
  });
});

describe("Switch", () => {
  it("is a switch named by its label that says whether it is on", () => {
    render(<Switch label="Runs" checked onChange={vi.fn()} />);

    expect(screen.getByRole("switch", { name: "Runs" })).toBeChecked();
  });

  it("asks for the opposite state when it is pressed", () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <Switch label="Runs" checked onChange={onChange} />,
    );

    fireEvent.click(screen.getByRole("switch", { name: "Runs" }));
    expect(onChange).toHaveBeenLastCalledWith(false);

    rerender(<Switch label="Runs" checked={false} onChange={onChange} />);
    expect(screen.getByRole("switch", { name: "Runs" })).not.toBeChecked();
    fireEvent.click(screen.getByRole("switch", { name: "Runs" }));
    expect(onChange).toHaveBeenLastCalledWith(true);
  });

  it("shows the colour square of what it switches, outside its name", () => {
    render(
      <Switch label="Runs" marker="activity" checked onChange={vi.fn()} />,
    );
    const marker = screen
      .getByRole("switch", { name: "Runs" })
      .querySelector('[data-area="activity"]');

    expect(marker).toHaveAttribute("aria-hidden", "true");
  });
});
