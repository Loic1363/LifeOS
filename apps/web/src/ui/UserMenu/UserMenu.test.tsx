import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { UserChip } from "../UserChip/UserChip";
import { UserMenu, type UserMenuProps } from "./UserMenu";

const THEMES = [
  { id: "default", label: "Default" },
  { id: "default-dark", label: "Default Dark" },
];

function renderMenu(props: Partial<UserMenuProps> = {}): {
  onEditProfile: ReturnType<typeof vi.fn>;
  onOpenSettings: ReturnType<typeof vi.fn>;
  onChooseTheme: ReturnType<typeof vi.fn>;
} {
  const handlers = {
    onEditProfile: vi.fn(),
    onOpenSettings: vi.fn(),
    onChooseTheme: vi.fn(),
  };
  render(
    <UserMenu
      name="Loïc"
      themes={THEMES}
      themeId="default"
      {...handlers}
      {...props}
    />,
  );
  return handlers;
}

const trigger = (): HTMLElement =>
  screen.getByRole("button", { name: "Account: Loïc" });

const open = (): HTMLElement => {
  fireEvent.click(trigger());
  return screen.getByRole("menu", { name: "Account" });
};

describe("UserMenu", () => {
  it("is the user chip, closed at first", () => {
    renderMenu();

    expect(trigger()).toHaveTextContent("Loïc");
    expect(trigger()).toHaveAttribute("aria-haspopup", "menu");
    expect(trigger()).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("opens on Edit profile, Settings and one theme per row, the current one checked", () => {
    renderMenu();
    const menu = open();

    expect(trigger()).toHaveAttribute("aria-expanded", "true");
    expect(trigger()).toHaveAttribute("aria-controls", menu.id);
    expect(
      within(menu)
        .getAllByRole("menuitem")
        .map((item) => item.textContent),
    ).toEqual(["Edit profile", "Settings"]);
    const themes = within(menu).getByRole("group", { name: "Theme" });
    expect(
      within(themes)
        .getAllByRole("menuitemradio")
        .map((item) => [item.textContent, item.getAttribute("aria-checked")]),
    ).toEqual([
      ["Default", "true"],
      ["Default Dark", "false"],
    ]);
    expect(within(menu).getByRole("separator")).toBeInTheDocument();
    expect(
      within(menu).getByRole("menuitem", { name: "Edit profile" }),
    ).toHaveFocus();
  });

  it("runs each action once and closes, the focus back on the chip", () => {
    const handlers = renderMenu();

    fireEvent.click(
      within(open()).getByRole("menuitem", { name: "Edit profile" }),
    );
    expect(handlers.onEditProfile).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("menu")).toBeNull();
    expect(trigger()).toHaveFocus();

    fireEvent.click(within(open()).getByRole("menuitem", { name: "Settings" }));
    expect(handlers.onOpenSettings).toHaveBeenCalledTimes(1);

    fireEvent.click(
      within(open()).getByRole("menuitemradio", { name: "Default Dark" }),
    );
    expect(handlers.onChooseTheme).toHaveBeenCalledExactlyOnceWith(
      "default-dark",
    );
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("does not choose the theme that is already the current one", () => {
    const handlers = renderMenu();

    fireEvent.click(
      within(open()).getByRole("menuitemradio", { name: "Default" }),
    );

    expect(handlers.onChooseTheme).not.toHaveBeenCalled();
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("moves through its rows with the arrows, Home and End, and wraps", () => {
    renderMenu();
    const menu = open();
    const focused = (): string | null =>
      document.activeElement?.textContent ?? null;

    fireEvent.keyDown(menu, { key: "ArrowDown" });
    expect(focused()).toBe("Settings");
    fireEvent.keyDown(menu, { key: "End" });
    expect(focused()).toBe("Default Dark");
    fireEvent.keyDown(menu, { key: "ArrowDown" });
    expect(focused()).toBe("Edit profile");
    fireEvent.keyDown(menu, { key: "ArrowUp" });
    expect(focused()).toBe("Default Dark");
    fireEvent.keyDown(menu, { key: "Home" });
    expect(focused()).toBe("Edit profile");
  });

  it("closes on Escape with the focus back on the chip, on Tab and on a press outside", () => {
    renderMenu();

    fireEvent.keyDown(open(), { key: "Escape" });
    expect(screen.queryByRole("menu")).toBeNull();
    expect(trigger()).toHaveFocus();

    fireEvent.keyDown(open(), { key: "Tab" });
    expect(screen.queryByRole("menu")).toBeNull();

    open();
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("closes when the chip is pressed again", () => {
    renderMenu();
    open();

    fireEvent.click(trigger());

    expect(screen.queryByRole("menu")).toBeNull();
  });
});

describe("UserChip", () => {
  it("shows the initial of the name without a photo, and the photo when there is one", () => {
    const { rerender } = render(<UserChip name="loïc" />);
    const chip = screen.getByRole("button", { name: "Account: loïc" });

    expect(chip).toHaveTextContent("L");
    expect(chip.querySelector("img")).toBeNull();
    expect(chip).not.toHaveAttribute("aria-haspopup");

    rerender(<UserChip name="loïc" photoUrl="/api/profile/photos/3" />);
    expect(chip.querySelector("img")).toHaveAttribute(
      "src",
      "/api/profile/photos/3",
    );
    expect(chip.querySelector("img")).toHaveAttribute("alt", "");
  });
});
