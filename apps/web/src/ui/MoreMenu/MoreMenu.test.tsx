import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { MenuEntry } from "../ContextMenu/ContextMenu";
import menuStyles from "../ContextMenu/ContextMenu.module.css?raw";
import { MoreMenu, menuPointUnder } from "./MoreMenu";

const ENTRIES: readonly MenuEntry[] = [
  { kind: "action", id: "anotherDay", label: "Another day" },
  { kind: "action", id: "decline", label: "Decline" },
  { kind: "action", id: "postpone", label: "Postpone" },
];

function renderMenu(onChoose = vi.fn()): HTMLElement {
  render(
    <MoreMenu
      label="More actions for Vacuum"
      entries={ENTRIES}
      onChoose={onChoose}
    />,
  );
  return screen.getByRole("button", { name: "More actions for Vacuum" });
}

describe("MoreMenu", () => {
  it("is a button that says it opens a menu, closed at first", () => {
    const trigger = renderMenu();

    expect(trigger).toHaveAttribute("aria-haspopup", "menu");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("opens a named menu with its entries and puts the focus on the first", () => {
    const trigger = renderMenu();

    fireEvent.click(trigger);

    const menu = screen.getByRole("menu", { name: "More actions for Vacuum" });
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(
      within(menu)
        .getAllByRole("menuitem")
        .map((item) => item.textContent),
    ).toEqual(["Another day", "Decline", "Postpone"]);
    expect(
      within(menu).getByRole("menuitem", { name: "Another day" }),
    ).toHaveFocus();
  });

  it("moves through its entries with the arrow keys, Home and End", () => {
    fireEvent.click(renderMenu());
    const menu = screen.getByRole("menu");
    const item = (name: string): HTMLElement =>
      within(menu).getByRole("menuitem", { name });

    fireEvent.keyDown(menu, { key: "ArrowDown" });
    expect(item("Decline")).toHaveFocus();
    fireEvent.keyDown(menu, { key: "End" });
    expect(item("Postpone")).toHaveFocus();
    fireEvent.keyDown(menu, { key: "ArrowDown" });
    expect(item("Another day")).toHaveFocus();
    fireEvent.keyDown(menu, { key: "ArrowUp" });
    expect(item("Postpone")).toHaveFocus();
    fireEvent.keyDown(menu, { key: "Home" });
    expect(item("Another day")).toHaveFocus();
  });

  it("chooses an entry, closes and gives the focus back to its button", () => {
    const onChoose = vi.fn();
    const trigger = renderMenu(onChoose);
    trigger.focus();
    fireEvent.click(trigger);

    fireEvent.click(screen.getByRole("menuitem", { name: "Decline" }));

    expect(onChoose).toHaveBeenCalledWith("decline");
    expect(screen.queryByRole("menu")).toBeNull();
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).toHaveFocus();
  });

  it("closes on Escape, on Tab and on a press outside, without choosing", () => {
    const onChoose = vi.fn();
    const trigger = renderMenu(onChoose);
    trigger.focus();

    fireEvent.click(trigger);
    fireEvent.keyDown(screen.getByRole("menu"), { key: "Escape" });
    expect(screen.queryByRole("menu")).toBeNull();
    expect(trigger).toHaveFocus();

    fireEvent.click(trigger);
    fireEvent.keyDown(screen.getByRole("menu"), { key: "Tab" });
    expect(screen.queryByRole("menu")).toBeNull();

    fireEvent.click(trigger);
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole("menu")).toBeNull();
    expect(onChoose).not.toHaveBeenCalled();
  });

  it("closes when its button is pressed again", () => {
    const trigger = renderMenu();

    fireEvent.click(trigger);
    fireEvent.pointerDown(trigger);
    fireEvent.click(trigger);

    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("opens under its button, the right edges aligned", () => {
    expect(menuPointUnder({ right: 358, bottom: 240 }, 224)).toEqual({
      x: 134,
      y: 240,
    });
  });

  it("has entries as tall as a large control on a phone", () => {
    expect(menuStyles).toMatch(
      /\[data-layout="narrow"\] \.item \{\s*height: var\(--size-control-lg\);/,
    );
  });
});
