import { fireEvent, render, screen } from "@testing-library/react";
import { useState, type ReactElement } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  NARROW_VIEWPORT_WIDTH,
  setViewportWidth,
} from "../../../test/viewport";
import { SidePanel } from "./SidePanel";

function PanelWithTrigger({
  autoFocusSecond = false,
}: {
  autoFocusSecond?: boolean;
}): ReactElement {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(true);
        }}
      >
        Open
      </button>
      <SidePanel
        open={open}
        label="Log day"
        header={<span>Wed 11 Nov</span>}
        closeLabel="Close panel"
        onClose={() => {
          setOpen(false);
        }}
      >
        <button type="button">First</button>
        <input aria-label="Second" autoFocus={autoFocusSecond} />
        <button type="button">Last</button>
      </SidePanel>
    </>
  );
}

function openPanel(): HTMLElement {
  const trigger = screen.getByRole("button", { name: "Open" });
  trigger.focus();
  fireEvent.click(trigger);
  return trigger;
}

describe("SidePanel", () => {
  it("renders nothing while closed", () => {
    render(
      <SidePanel open={false} label="Log day" onClose={vi.fn()}>
        Content
      </SidePanel>,
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("opens as a named modal dialog with its header and content", () => {
    render(<PanelWithTrigger />);
    openPanel();
    const dialog = screen.getByRole("dialog", { name: "Log day" });
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(dialog).toHaveAttribute("data-layout", "wide");
    expect(dialog).toHaveTextContent("Wed 11 Nov");
    expect(screen.getByRole("button", { name: "First" })).toBeInTheDocument();
  });

  it("moves focus inside when it opens", () => {
    render(<PanelWithTrigger />);
    openPanel();
    expect(screen.getByRole("dialog")).toContainElement(
      document.activeElement as HTMLElement,
    );
  });

  it("keeps the focus a child asked for", () => {
    render(<PanelWithTrigger autoFocusSecond />);
    openPanel();
    expect(screen.getByRole("textbox", { name: "Second" })).toHaveFocus();
  });

  it("closes with its close button and returns focus to the trigger", () => {
    render(<PanelWithTrigger />);
    const trigger = openPanel();
    fireEvent.click(screen.getByRole("button", { name: "Close panel" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it("closes with Escape and returns focus to the trigger", () => {
    render(<PanelWithTrigger autoFocusSecond />);
    const trigger = openPanel();
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it("closes when the page behind it is clicked", () => {
    render(<PanelWithTrigger />);
    openPanel();
    fireEvent.click(screen.getByTestId("panel-backdrop"));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("wraps Tab from the last control to the first", () => {
    render(<PanelWithTrigger />);
    openPanel();
    const close = screen.getByRole("button", { name: "Close panel" });
    const last = screen.getByRole("button", { name: "Last" });
    last.focus();
    fireEvent.keyDown(last, { key: "Tab" });
    expect(close).toHaveFocus();
  });

  it("wraps Shift+Tab from the first control to the last", () => {
    render(<PanelWithTrigger />);
    openPanel();
    const close = screen.getByRole("button", { name: "Close panel" });
    const last = screen.getByRole("button", { name: "Last" });
    close.focus();
    fireEvent.keyDown(close, { key: "Tab", shiftKey: true });
    expect(last).toHaveFocus();
  });

  it("leaves Tab alone between two controls inside", () => {
    render(<PanelWithTrigger />);
    openPanel();
    const first = screen.getByRole("button", { name: "First" });
    first.focus();
    expect(fireEvent.keyDown(first, { key: "Tab" })).toBe(true);
    expect(first).toHaveFocus();
  });

  it("fills the screen over a scrim on a narrow screen", () => {
    setViewportWidth(NARROW_VIEWPORT_WIDTH);
    render(<PanelWithTrigger />);
    openPanel();
    expect(screen.getByRole("dialog")).toHaveAttribute("data-layout", "narrow");
    expect(screen.getByTestId("panel-backdrop")).toHaveAttribute(
      "data-layout",
      "narrow",
    );
  });
});
