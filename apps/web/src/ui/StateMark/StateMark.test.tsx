import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MARKED_STATES, StateMark, StateMarks } from "./StateMark";

describe("StateMark", () => {
  it("draws a ring while planned and a glyph of its own for every other state", () => {
    const { container } = render(
      <>
        {MARKED_STATES.map((state) => (
          <StateMark key={state} state={state} />
        ))}
      </>,
    );
    const marks = [...container.querySelectorAll("[data-state]")];

    expect(marks.map((mark) => mark.getAttribute("data-state"))).toEqual([
      "planned",
      "done",
      "declined",
      "postponed",
      "missed",
    ]);
    expect(marks.map((mark) => mark.querySelector("svg") !== null)).toEqual([
      false,
      true,
      true,
      true,
      true,
    ]);
    expect(new Set(marks.slice(1).map((mark) => mark.innerHTML)).size).toBe(
      marks.length - 1,
    );
  });

  it("is hidden from assistive technology without a label, and an image with one", () => {
    const { container } = render(
      <>
        <StateMark state="done" />
        <StateMark state="missed" size="sm" label="Missed on Wed 28 Oct" />
      </>,
    );

    expect(container.querySelector('[data-state="done"]')).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    const named = screen.getByRole("img", { name: "Missed on Wed 28 Oct" });
    expect(named).toHaveAttribute("data-size", "sm");
    expect(named).toHaveAttribute("title", "Missed on Wed 28 Oct");
  });
});

describe("StateMarks", () => {
  it("lists the marks in order under one name", () => {
    render(
      <StateMarks
        label="Last occurrences of Vacuum"
        items={[
          { key: "a", state: "missed", label: "Missed on Wed 28 Oct" },
          { key: "b", state: "done", label: "Done on Wed 4 Nov" },
        ]}
      />,
    );
    const list = screen.getByRole("list", {
      name: "Last occurrences of Vacuum",
    });

    expect(
      within(list)
        .getAllByRole("img")
        .map((mark) => [
          mark.getAttribute("aria-label"),
          mark.getAttribute("data-state"),
        ]),
    ).toEqual([
      ["Missed on Wed 28 Oct", "missed"],
      ["Done on Wed 4 Nov", "done"],
    ]);
  });
});
