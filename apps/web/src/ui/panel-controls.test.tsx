import { fireEvent, render, screen, within } from "@testing-library/react";
import { useState, type ReactElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { ChipGroup } from "./ChipGroup/ChipGroup";
import { InlineNumberEdit } from "./InlineNumberEdit/InlineNumberEdit";
import { CounterRow } from "./QuantityStepper/QuantityStepper";
import { ScoreScale } from "./ScoreScale/ScoreScale";
import { SegmentedControl } from "./SegmentedControl/SegmentedControl";
import { SidePanel } from "./SidePanel/SidePanel";
import { TextField } from "./TextField/TextField";

describe("ScoreScale", () => {
  it("offers one large button per score, none selected while empty", () => {
    render(
      <ScoreScale
        label="Mood"
        min={1}
        max={5}
        value={null}
        onChange={vi.fn()}
      />,
    );
    const scores = within(
      screen.getByRole("radiogroup", { name: "Mood" }),
    ).getAllByRole("radio");
    expect(scores.map((score) => score.textContent)).toEqual([
      "1",
      "2",
      "3",
      "4",
      "5",
    ]);
    expect(
      scores.every((score) => score.getAttribute("aria-checked") === "false"),
    ).toBe(true);
  });

  it("selects a score and clears it when the active one is chosen again", () => {
    const onChange = vi.fn();
    render(
      <ScoreScale
        label="Energy"
        min={1}
        max={5}
        value={4}
        onChange={onChange}
      />,
    );
    const energy = within(screen.getByRole("radiogroup", { name: "Energy" }));
    expect(energy.getByRole("radio", { name: "4" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    fireEvent.click(energy.getByRole("radio", { name: "2" }));
    expect(onChange).toHaveBeenLastCalledWith(2);
    fireEvent.click(energy.getByRole("radio", { name: "4" }));
    expect(onChange).toHaveBeenLastCalledWith(null);
  });

  it("makes every score a focusable button", () => {
    render(
      <ScoreScale
        label="Mood"
        min={1}
        max={5}
        value={null}
        onChange={vi.fn()}
      />,
    );
    const three = screen.getByRole("radio", { name: "3" });
    three.focus();
    expect(three).toHaveFocus();
    expect(three.tagName).toBe("BUTTON");
  });
});

const ABV_TEXT = /^\d{0,2}(\.\d?)?$/;

function AbvSample({
  onCommit,
}: {
  onCommit: (text: string) => void;
}): ReactElement {
  const [value, setValue] = useState("5");
  return (
    <InlineNumberEdit
      label="Beer ABV"
      value={value}
      display={`${value} %`}
      suffix="%"
      accepts={(text) => ABV_TEXT.test(text)}
      onCommit={(text) => {
        setValue(text);
        onCommit(text);
      }}
    />
  );
}

function openAbvField(): HTMLElement {
  fireEvent.click(screen.getByRole("button", { name: "Beer ABV: 5 %" }));
  return screen.getByRole("textbox", { name: "Beer ABV" });
}

describe("InlineNumberEdit", () => {
  it("shows its value as a small button until clicked", () => {
    render(<AbvSample onCommit={vi.fn()} />);
    expect(
      screen.getByRole("button", { name: "Beer ABV: 5 %" }),
    ).toHaveTextContent("5 %");
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });

  it("edits in place and commits with Enter", () => {
    const onCommit = vi.fn();
    render(<AbvSample onCommit={onCommit} />);
    const field = openAbvField();
    expect(field).toHaveFocus();
    fireEvent.change(field, { target: { value: "6.5" } });
    fireEvent.keyDown(field, { key: "Enter" });
    expect(onCommit).toHaveBeenCalledWith("6.5");
    expect(
      screen.getByRole("button", { name: "Beer ABV: 6.5 %" }),
    ).toBeInTheDocument();
  });

  it("commits when the field loses the focus", () => {
    const onCommit = vi.fn();
    render(<AbvSample onCommit={onCommit} />);
    const field = openAbvField();
    fireEvent.change(field, { target: { value: "8" } });
    fireEvent.blur(field);
    expect(onCommit).toHaveBeenCalledWith("8");
  });

  it("refuses characters its filter rejects", () => {
    render(<AbvSample onCommit={vi.fn()} />);
    const field = openAbvField();
    fireEvent.change(field, { target: { value: "5a" } });
    expect(field).toHaveValue("5");
  });

  it("cancels with Escape without letting the key reach the page", () => {
    const onCommit = vi.fn();
    const pageKeys = vi.fn();
    document.addEventListener("keydown", pageKeys);
    render(<AbvSample onCommit={onCommit} />);
    const field = openAbvField();
    fireEvent.change(field, { target: { value: "9" } });
    fireEvent.keyDown(field, { key: "Escape" });
    document.removeEventListener("keydown", pageKeys);
    expect(onCommit).not.toHaveBeenCalled();
    expect(pageKeys).not.toHaveBeenCalled();
    expect(
      screen.getByRole("button", { name: "Beer ABV: 5 %" }),
    ).toBeInTheDocument();
  });

  it("marks an invalid value", () => {
    render(
      <InlineNumberEdit
        label="Wine ABV"
        value=""
        display="– %"
        invalid
        onCommit={vi.fn()}
      />,
    );
    expect(
      screen.getByRole("button", { name: "Wine ABV: – %" }),
    ).toHaveAttribute("data-invalid", "true");
  });
});

describe("CounterRow as a tile", () => {
  it("takes the tint of its area when highlighted, and holds extra rows", () => {
    render(
      <CounterRow
        label="Beer"
        detail="99 cl"
        density="tile"
        highlight="drinks"
        quantity={3}
        onDecrease={vi.fn()}
        onIncrease={vi.fn()}
        extra={<p>50 cl · 6 %</p>}
      >
        <span>Sizes</span>
      </CounterRow>,
    );
    const tile = screen.getByRole("group", { name: "Beer" });
    expect(tile).toHaveAttribute("data-density", "tile");
    expect(tile).toHaveAttribute("data-highlight", "drinks");
    expect(tile).toHaveTextContent("99 cl");
    expect(within(tile).getByText("50 cl · 6 %")).toBeInTheDocument();
  });

  it("has no tint without a highlight", () => {
    render(
      <CounterRow
        label="Soda"
        density="tile"
        quantity={0}
        onDecrease={vi.fn()}
        onIncrease={vi.fn()}
      />,
    );
    expect(screen.getByRole("group", { name: "Soda" })).not.toHaveAttribute(
      "data-highlight",
    );
  });

  it("keeps the + key of a nested row inside that row", () => {
    const outer = vi.fn();
    const inner = vi.fn();
    render(
      <CounterRow
        label="Beer"
        density="tile"
        quantity={1}
        onDecrease={vi.fn()}
        onIncrease={outer}
        extra={
          <CounterRow
            label="Beer 50 cl 6 %"
            density="sub"
            quantity={1}
            onDecrease={vi.fn()}
            onIncrease={inner}
          />
        }
      />,
    );
    const nestedPlus = screen.getByRole("button", {
      name: "Add one Beer 50 cl 6 %",
    });
    fireEvent.keyDown(nestedPlus, { key: "+" });
    expect(inner).toHaveBeenCalledOnce();
    expect(outer).not.toHaveBeenCalled();
  });
});

describe("ChipGroup with short labels", () => {
  it("gives each pill its full accessible name", () => {
    render(
      <ChipGroup
        label="Beer size"
        value="330"
        options={[
          { value: "500", label: "50", accessibleLabel: "50 cl" },
          { value: "330", label: "33", accessibleLabel: "33 cl" },
          { value: "250", label: "25 cl" },
        ]}
        onChange={vi.fn()}
      />,
    );
    const selected = screen.getByRole("radio", { name: "33 cl" });
    expect(selected).toHaveTextContent("33");
    expect(selected).toHaveAttribute("aria-checked", "true");
  });
});

describe("ChipGroup with one option", () => {
  it("shows a static pill instead of a choice", () => {
    render(
      <ChipGroup
        label="Water size"
        value="250"
        options={[{ value: "250", label: "25 cl" }]}
        onChange={vi.fn()}
      />,
    );
    expect(screen.queryByRole("radiogroup")).not.toBeInTheDocument();
    expect(screen.getByText("25 cl")).toHaveAttribute("data-static", "true");
  });
});

describe("SegmentedControl, large", () => {
  it("carries its size", () => {
    render(
      <SegmentedControl
        label="Answer"
        size="large"
        stretch
        value={null}
        options={[
          { value: "yes", label: "Yes" },
          { value: "no", label: "No" },
        ]}
        onChange={vi.fn()}
      />,
    );
    expect(screen.getByRole("radiogroup", { name: "Answer" })).toHaveAttribute(
      "data-size",
      "large",
    );
  });
});

describe("TextField, display scale", () => {
  it("shows a large number with its unit", () => {
    const { container } = render(
      <TextField
        label="Weight"
        value="101.2"
        width="weight"
        scale="display"
        suffix="kg"
        labelHidden
        onChange={vi.fn()}
      />,
    );
    expect(screen.getByRole("textbox", { name: "Weight" })).toHaveValue(
      "101.2",
    );
    const field = container.firstElementChild;
    expect(field).toHaveAttribute("data-scale", "display");
    expect(field).toHaveAttribute("data-width", "weight");
    expect(field).toHaveTextContent("kg");
  });
});

describe("SidePanel footer", () => {
  it("shows its footer below the content, inside the dialog", () => {
    render(
      <SidePanel
        open
        label="Log day"
        onClose={vi.fn()}
        footer={<button type="button">Done</button>}
      >
        <p>Content</p>
      </SidePanel>,
    );
    const dialog = screen.getByRole("dialog", { name: "Log day" });
    const done = within(dialog).getByRole("button", { name: "Done" });
    expect(done.closest("footer")).not.toBeNull();
  });
});
