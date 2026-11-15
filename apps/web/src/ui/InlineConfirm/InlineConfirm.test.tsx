import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { InlineConfirm } from "./InlineConfirm";

describe("InlineConfirm", () => {
  it("asks in place before it confirms", () => {
    const onConfirm = vi.fn();
    render(
      <InlineConfirm
        action="Remove"
        actionLabel="Remove set 2"
        question="Remove this set?"
        onConfirm={onConfirm}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Remove set 2" }));

    expect(onConfirm).not.toHaveBeenCalled();
    expect(
      screen.getByRole("group", { name: "Remove this set?" }),
    ).toHaveTextContent("Remove this set?");

    fireEvent.click(screen.getByRole("button", { name: "Remove" }));

    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("group")).toBeNull();
  });

  it("goes back to the action when the question is cancelled", () => {
    const onConfirm = vi.fn();
    render(
      <InlineConfirm
        action="Delete routine"
        question="Delete this routine?"
        confirm="Delete"
        onConfirm={onConfirm}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Delete routine" }));
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(onConfirm).not.toHaveBeenCalled();
    expect(
      screen.getByRole("button", { name: "Delete routine" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Delete" })).toBeNull();
  });
});
