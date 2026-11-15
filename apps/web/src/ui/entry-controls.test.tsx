import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AlertBanner } from "./AlertBanner/AlertBanner";
import { ChipGroup } from "./ChipGroup/ChipGroup";
import { DateField } from "./DateField/DateField";
import { PanelSection } from "./PanelSection/PanelSection";
import { PillButton } from "./PillSelect/PillSelect";
import { CounterRow, QuantityStepper } from "./QuantityStepper/QuantityStepper";
import { SegmentedControl } from "./SegmentedControl/SegmentedControl";
import { StatusNote } from "./StatusNote/StatusNote";
import { TextArea } from "./TextArea/TextArea";
import { TextField } from "./TextField/TextField";

describe("PillButton", () => {
  it("shows a text and reports clicks", () => {
    const onClick = vi.fn();
    render(<PillButton label="Go to today" text="Today" onClick={onClick} />);
    const pill = screen.getByRole("button", { name: "Go to today" });
    expect(pill).toHaveTextContent("Today");
    fireEvent.click(pill);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("can hold only an icon, named by its label", () => {
    render(
      <PillButton
        label="Previous day"
        icon={<svg data-testid="arrow" />}
        onClick={vi.fn()}
      />,
    );
    const pill = screen.getByRole("button", { name: "Previous day" });
    expect(pill).toContainElement(screen.getByTestId("arrow"));
    expect(pill).toHaveAttribute("title", "Previous day");
  });

  it("ignores clicks while disabled", () => {
    const onClick = vi.fn();
    render(
      <PillButton label="Next day" text="Next" disabled onClick={onClick} />,
    );
    const pill = screen.getByRole("button", { name: "Next day" });
    expect(pill).toBeDisabled();
    fireEvent.click(pill);
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe("SegmentedControl with an optional answer", () => {
  const SCORES = [
    { value: "1", label: "1" },
    { value: "2", label: "2" },
    { value: "3", label: "3" },
  ] as const;

  it("selects nothing while the value is empty", () => {
    render(
      <SegmentedControl
        options={SCORES}
        value={null}
        label="Mood"
        onChange={vi.fn()}
      />,
    );
    const checked = within(screen.getByRole("radiogroup", { name: "Mood" }))
      .getAllByRole("radio")
      .map((segment) => segment.getAttribute("aria-checked"));
    expect(checked).toEqual(["false", "false", "false"]);
  });

  it("clears the answer when the selected value is chosen again", () => {
    const onChange = vi.fn();
    const onClear = vi.fn();
    render(
      <SegmentedControl
        options={SCORES}
        value="2"
        label="Mood"
        stretch
        onChange={onChange}
        onClear={onClear}
      />,
    );
    fireEvent.click(screen.getByRole("radio", { name: "2" }));
    expect(onClear).toHaveBeenCalledOnce();
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("radio", { name: "3" }));
    expect(onChange).toHaveBeenCalledWith("3");
    expect(screen.getByRole("radiogroup")).toHaveAttribute(
      "data-stretch",
      "true",
    );
  });

  it("keeps the selected value when it cannot be cleared", () => {
    const onChange = vi.fn();
    render(
      <SegmentedControl
        options={SCORES}
        value="2"
        label="Mood"
        onChange={onChange}
      />,
    );
    fireEvent.click(screen.getByRole("radio", { name: "2" }));
    expect(onChange).toHaveBeenCalledWith("2");
  });
});

describe("TextField", () => {
  it("shows its label, value and suffix and reports typing", () => {
    const onChange = vi.fn();
    render(
      <TextField
        label="Weight"
        value="82.4"
        suffix="kg"
        inputMode="decimal"
        width="md"
        onChange={onChange}
      />,
    );
    const input = screen.getByRole("textbox", { name: "Weight" });
    expect(input).toHaveValue("82.4");
    expect(input).toHaveAttribute("inputmode", "decimal");
    expect(screen.getByText("kg")).toBeInTheDocument();
    fireEvent.change(input, { target: { value: "82.45" } });
    expect(onChange).toHaveBeenCalledWith("82.45");
  });

  it("names the input when its label is hidden", () => {
    render(
      <TextField
        label="Beer ABV"
        value="5"
        suffix="%"
        width="sm"
        labelHidden
        onChange={vi.fn()}
      />,
    );
    expect(screen.getByRole("textbox", { name: "Beer ABV" })).toHaveValue("5");
    expect(screen.queryByText("Beer ABV")).not.toBeInTheDocument();
  });

  it("shows a hint, described on the input, without marking it invalid", () => {
    render(
      <TextField
        label="Description"
        value=""
        hint="Add a description to save the outing"
        onChange={vi.fn()}
      />,
    );
    const input = screen.getByRole("textbox", { name: "Description" });
    expect(input).toHaveAccessibleDescription(
      "Add a description to save the outing",
    );
    expect(input).toHaveAttribute("aria-invalid", "false");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("shows an error under the field instead of the hint", () => {
    render(
      <TextField
        label="Weight"
        value="500"
        hint="In kilograms"
        error="Too big: expected number to be <=300"
        onChange={vi.fn()}
      />,
    );
    const input = screen.getByRole("textbox", { name: "Weight" });
    expect(input).toBeInvalid();
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Too big: expected number to be <=300",
    );
    expect(screen.queryByText("In kilograms")).not.toBeInTheDocument();
  });

  it("shows a counter and limits the length", () => {
    render(
      <TextField
        label="Description"
        value="Dinner"
        maxLength={120}
        counter="6/120"
        onChange={vi.fn()}
      />,
    );
    expect(screen.getByText("6/120")).toBeInTheDocument();
    expect(screen.getByRole("textbox")).toHaveAttribute("maxlength", "120");
  });

  it("can be a time field", () => {
    render(
      <TextField label="Start" type="time" value="22:00" onChange={vi.fn()} />,
    );
    expect(screen.getByLabelText("Start")).toHaveAttribute("type", "time");
  });
});

describe("TextArea", () => {
  it("shows its value and reports typing", () => {
    const onChange = vi.fn();
    render(
      <TextArea
        label="Memo"
        value="Quiet day"
        labelHidden
        onChange={onChange}
      />,
    );
    const input = screen.getByRole("textbox", { name: "Memo" });
    expect(input).toHaveValue("Quiet day");
    fireEvent.change(input, { target: { value: "Quiet day." } });
    expect(onChange).toHaveBeenCalledWith("Quiet day.");
  });

  it("shows its counter and its error", () => {
    render(
      <TextArea
        label="Memo"
        value="x"
        maxLength={2000}
        counter="1950/2000"
        error="Too long"
        onChange={vi.fn()}
      />,
    );
    expect(screen.getByText("1950/2000")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Too long");
    expect(screen.getByRole("textbox", { name: "Memo" })).toBeInvalid();
  });
});

describe("DateField", () => {
  it("shows a date, bounded by its latest day", () => {
    render(
      <DateField
        label="Jump to a day"
        value="2026-11-10"
        max="2026-11-11"
        onChange={vi.fn()}
      />,
    );
    const field = screen.getByLabelText("Jump to a day");
    expect(field).toHaveValue("2026-11-10");
    expect(field).toHaveAttribute("max", "2026-11-11");
  });

  it("reports a chosen day and ignores a cleared field", () => {
    const onChange = vi.fn();
    render(
      <DateField
        label="Jump to a day"
        value="2026-11-10"
        onChange={onChange}
      />,
    );
    const field = screen.getByLabelText("Jump to a day");
    fireEvent.change(field, { target: { value: "2026-11-03" } });
    fireEvent.change(field, { target: { value: "" } });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith("2026-11-03");
  });
});

describe("QuantityStepper", () => {
  it("shows the quantity between a minus and a plus button", () => {
    const onDecrease = vi.fn();
    const onIncrease = vi.fn();
    render(
      <QuantityStepper
        label="Beer"
        quantity={3}
        onDecrease={onDecrease}
        onIncrease={onIncrease}
      />,
    );
    expect(
      screen.getByRole("status", { name: "Beer quantity" }),
    ).toHaveTextContent("3");
    fireEvent.click(screen.getByRole("button", { name: "Add one Beer" }));
    fireEvent.click(screen.getByRole("button", { name: "Remove one Beer" }));
    expect(onIncrease).toHaveBeenCalledOnce();
    expect(onDecrease).toHaveBeenCalledOnce();
  });

  it("cannot go below zero or above its limit", () => {
    render(
      <QuantityStepper
        label="Beer"
        quantity={0}
        canIncrease={false}
        onDecrease={vi.fn()}
        onIncrease={vi.fn()}
      />,
    );
    expect(
      screen.getByRole("button", { name: "Remove one Beer" }),
    ).toBeDisabled();
    expect(screen.getByRole("button", { name: "Add one Beer" })).toBeDisabled();
  });
});

describe("CounterRow", () => {
  function renderRow(quantity = 1, canIncrease = true) {
    const onDecrease = vi.fn();
    const onIncrease = vi.fn();
    render(
      <CounterRow
        label="Beer"
        detail="1.5 L"
        quantity={quantity}
        canIncrease={canIncrease}
        onDecrease={onDecrease}
        onIncrease={onIncrease}
      >
        <input aria-label="Beer ABV" />
      </CounterRow>,
    );
    return { onDecrease, onIncrease };
  }

  it("is a named group holding its name, detail, stepper and options", () => {
    renderRow();
    const row = screen.getByRole("group", { name: "Beer" });
    expect(row).toHaveTextContent("Beer");
    expect(row).toHaveTextContent("1.5 L");
    expect(
      within(row).getByRole("textbox", { name: "Beer ABV" }),
    ).toBeInTheDocument();
  });

  it("adds and removes with the + and - keys when the row has focus", () => {
    const { onDecrease, onIncrease } = renderRow();
    const plus = screen.getByRole("button", { name: "Add one Beer" });
    plus.focus();
    fireEvent.keyDown(plus, { key: "+" });
    fireEvent.keyDown(plus, { key: "-" });
    expect(onIncrease).toHaveBeenCalledOnce();
    expect(onDecrease).toHaveBeenCalledOnce();
  });

  it("leaves the keys to a text field inside the row", () => {
    const { onDecrease, onIncrease } = renderRow();
    const field = screen.getByRole("textbox", { name: "Beer ABV" });
    fireEvent.keyDown(field, { key: "+" });
    fireEvent.keyDown(field, { key: "-" });
    expect(onIncrease).not.toHaveBeenCalled();
    expect(onDecrease).not.toHaveBeenCalled();
  });

  it("ignores a key its buttons would refuse", () => {
    const { onDecrease, onIncrease } = renderRow(0, false);
    const row = screen.getByRole("group", { name: "Beer" });
    fireEvent.keyDown(row, { key: "+" });
    fireEvent.keyDown(row, { key: "-" });
    expect(onIncrease).not.toHaveBeenCalled();
    expect(onDecrease).not.toHaveBeenCalled();
  });
});

describe("ChipGroup", () => {
  const SIZES = [
    { value: "500", label: "50 cl", count: 3 },
    { value: "330", label: "33 cl", count: 0 },
    { value: "250", label: "25 cl" },
  ] as const;

  it("marks the selected chip and shows counts above zero", () => {
    render(
      <ChipGroup
        options={SIZES}
        value="500"
        label="Beer size"
        onChange={vi.fn()}
      />,
    );
    const chips = within(
      screen.getByRole("radiogroup", { name: "Beer size" }),
    ).getAllByRole("radio");
    expect(chips.map((chip) => chip.getAttribute("aria-checked"))).toEqual([
      "true",
      "false",
      "false",
    ]);
    expect(chips.map((chip) => chip.textContent)).toEqual([
      "50 cl3",
      "33 cl",
      "25 cl",
    ]);
  });

  it("reports the chosen chip", () => {
    const onChange = vi.fn();
    render(
      <ChipGroup
        options={SIZES}
        value="500"
        label="Beer size"
        onChange={onChange}
      />,
    );
    fireEvent.click(screen.getByRole("radio", { name: "33 cl" }));
    expect(onChange).toHaveBeenCalledWith("330");
  });
});

describe("StatusNote", () => {
  it.each(["progress", "success", "error"] as const)(
    "announces its text with the %s tone",
    (tone) => {
      render(<StatusNote tone={tone} text="Saved" />);
      const status = screen.getByRole("status");
      expect(status).toHaveTextContent("Saved");
      expect(status.parentElement).toHaveAttribute("data-tone", tone);
      expect(screen.queryByRole("button")).not.toBeInTheDocument();
    },
  );

  it("can show a small dot instead of an icon", () => {
    const { container } = render(
      <StatusNote tone="success" text="Saved" indicator="dot" />,
    );
    const note = screen.getByRole("status").parentElement;
    expect(note).toHaveAttribute("data-indicator", "dot");
    expect(container.querySelector("svg")).toBeNull();
  });

  it("offers its action", () => {
    const onClick = vi.fn();
    render(
      <StatusNote
        tone="error"
        text="Couldn't save"
        action={{ label: "Retry", onClick }}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(onClick).toHaveBeenCalledOnce();
  });
});

describe("AlertBanner", () => {
  it("alerts with its message and offers its action", () => {
    const onClick = vi.fn();
    render(
      <AlertBanner
        message="Couldn't load this day"
        action={{ label: "Retry", onClick }}
      />,
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Couldn't load this day",
    );
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("can stand without an action", () => {
    render(<AlertBanner message="Couldn't load this day" />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});

describe("PanelSection", () => {
  it("is a card named by its heading, with its square and content", () => {
    render(
      <PanelSection marker="drinks" title="Drinks">
        <p>Rows</p>
      </PanelSection>,
    );
    const section = screen.getByRole("region", { name: "Drinks" });
    const heading = screen.getByRole("heading", { name: "Drinks" });
    expect(heading.querySelector('[data-area="drinks"]')).not.toBeNull();
    expect(section).toHaveTextContent("Rows");
  });

  it("shows its one-line summary beside the title", () => {
    render(
      <PanelSection
        marker="body"
        title="Body"
        summary="Last weigh-in Thu · 101.2 kg"
      >
        <p>Weight</p>
      </PanelSection>,
    );
    const summary = screen.getByText("Last weigh-in Thu · 101.2 kg");
    expect(summary).toHaveAttribute("title", "Last weigh-in Thu · 101.2 kg");
    expect(screen.getByRole("heading", { name: "Body" })).not.toContainElement(
      summary,
    );
  });

  it("leaves the summary out when it is empty", () => {
    const { container } = render(
      <PanelSection marker="neutral" title="Memo" summary="">
        <p>Text</p>
      </PanelSection>,
    );
    expect(container.querySelector('[data-part="card-header"] p')).toBeNull();
  });

  it("shows an error that belongs to the whole section", () => {
    render(
      <PanelSection marker="drinks" title="Drinks" error="Too many servings">
        <p>Rows</p>
      </PanelSection>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Too many servings");
  });
});
