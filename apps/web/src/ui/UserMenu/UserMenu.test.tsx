import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi, type Mock } from "vitest";
import { UserChip } from "../UserChip/UserChip";
import { UserMenu, type UserMenuChooser, type UserMenuProps } from "./UserMenu";

function chooser(
  key: string,
  label: string,
  options: readonly [string, string][],
  value: string,
): UserMenuChooser & { onChoose: Mock<(id: string) => void> } {
  return {
    key,
    label,
    value,
    options: options.map(([id, optionLabel]) => ({
      id,
      label: optionLabel,
      preview: <span>{`${optionLabel} preview`}</span>,
    })),
    onChoose: vi.fn<(id: string) => void>(),
  };
}

function renderMenu(props: Partial<UserMenuProps> = {}) {
  const theme = chooser(
    "theme",
    "Theme",
    [
      ["default", "Default"],
      ["default-dark", "Default Dark"],
    ],
    "default",
  );
  const style = chooser(
    "style",
    "Style",
    [
      ["classic", "Classic"],
      ["source", "Source"],
    ],
    "classic",
  );
  const handlers = {
    onEditProfile: vi.fn(),
    onOpenSettings: vi.fn(),
  };
  render(
    <UserMenu name="Loïc" choosers={[theme, style]} {...handlers} {...props} />,
  );
  return { ...handlers, theme, style };
}

const trigger = (): HTMLElement =>
  screen.getByRole("button", { name: "Account: Loïc" });

const open = (): HTMLElement => {
  fireEvent.click(trigger());
  return screen.getByRole("menu", { name: "Account" });
};

const focused = (): string | null =>
  document.activeElement?.getAttribute("aria-label") ??
  document.activeElement?.textContent ??
  null;

describe("UserMenu", () => {
  it("is the user chip, closed at first", () => {
    renderMenu();

    expect(trigger()).toHaveTextContent("Loïc");
    expect(trigger()).toHaveAttribute("aria-haspopup", "menu");
    expect(trigger()).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("opens on Edit profile, Settings, then Theme and Style with their current choice", () => {
    renderMenu();
    const menu = open();

    expect(trigger()).toHaveAttribute("aria-expanded", "true");
    expect(trigger()).toHaveAttribute("aria-controls", menu.id);
    expect(
      within(menu)
        .getAllByRole("menuitem")
        .map((item) => item.getAttribute("aria-label") ?? item.textContent),
    ).toEqual(["Edit profile", "Settings", "Theme: Default", "Style: Classic"]);
    expect(within(menu).getByRole("separator")).toBeInTheDocument();
    expect(
      within(menu).getByRole("menuitem", { name: "Edit profile" }),
    ).toHaveFocus();
  });

  it("runs Edit profile and Settings once and closes, the focus back on the chip", () => {
    const handlers = renderMenu();

    fireEvent.click(
      within(open()).getByRole("menuitem", { name: "Edit profile" }),
    );
    expect(handlers.onEditProfile).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("menu")).toBeNull();
    expect(trigger()).toHaveFocus();

    fireEvent.click(within(open()).getByRole("menuitem", { name: "Settings" }));
    expect(handlers.onOpenSettings).toHaveBeenCalledTimes(1);
  });

  it("opens the style chooser in place, with one card per style and the current one checked and focused", () => {
    renderMenu();

    fireEvent.click(
      within(open()).getByRole("menuitem", { name: "Style: Classic" }),
    );

    expect(screen.queryByRole("menu")).toBeNull();
    const chooserPanel = screen.getByRole("group", { name: "Style" });
    const cards = within(chooserPanel).getByRole("radiogroup", {
      name: "Style",
    });
    expect(
      within(cards)
        .getAllByRole("radio")
        .map((radio) => [
          radio.closest("label")?.textContent,
          (radio as HTMLInputElement).checked,
        ]),
    ).toEqual([
      ["Classic previewClassic", true],
      ["Source previewSource", false],
    ]);
    expect(within(cards).getByRole("radio", { checked: true })).toHaveFocus();
  });

  it("chooses a style from its card and stays open on the chooser", () => {
    const { style, theme } = renderMenu();
    fireEvent.click(
      within(open()).getByRole("menuitem", { name: "Style: Classic" }),
    );

    fireEvent.click(screen.getByRole("radio", { name: /Source/ }));

    expect(style.onChoose).toHaveBeenCalledExactlyOnceWith("source");
    expect(theme.onChoose).not.toHaveBeenCalled();
    expect(screen.getByRole("group", { name: "Style" })).toBeInTheDocument();
  });

  it("chooses a theme from the theme chooser", () => {
    const { theme } = renderMenu();
    fireEvent.click(
      within(open()).getByRole("menuitem", { name: "Theme: Default" }),
    );

    fireEvent.click(screen.getByRole("radio", { name: /Default Dark/ }));

    expect(theme.onChoose).toHaveBeenCalledExactlyOnceWith("default-dark");
  });

  it("goes back to the menu on Back or Escape, the focus on the row it came from", () => {
    renderMenu();
    fireEvent.click(
      within(open()).getByRole("menuitem", { name: "Style: Classic" }),
    );

    fireEvent.keyDown(screen.getByRole("group", { name: "Style" }), {
      key: "Escape",
    });
    expect(screen.getByRole("menu", { name: "Account" })).toBeInTheDocument();
    expect(focused()).toBe("Style: Classic");

    fireEvent.click(screen.getByRole("menuitem", { name: "Theme: Default" }));
    fireEvent.click(
      screen.getByRole("button", {
        name: "Back to the account menu from Theme",
      }),
    );
    expect(focused()).toBe("Theme: Default");
  });

  it("closes from the chooser on Tab and on a press outside", () => {
    renderMenu();
    fireEvent.click(
      within(open()).getByRole("menuitem", { name: "Style: Classic" }),
    );

    fireEvent.keyDown(screen.getByRole("group", { name: "Style" }), {
      key: "Tab",
    });
    expect(screen.queryByRole("group", { name: "Style" })).toBeNull();

    fireEvent.click(within(open()).getByRole("menuitem", { name: /Style/ }));
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole("group", { name: "Style" })).toBeNull();
  });

  it("opens on the menu again after the chooser was left open", () => {
    renderMenu();
    fireEvent.click(
      within(open()).getByRole("menuitem", { name: "Style: Classic" }),
    );
    fireEvent.pointerDown(document.body);

    expect(open()).toBeInTheDocument();
  });

  it("moves through its rows with the arrows, Home and End, and wraps", () => {
    renderMenu();
    const menu = open();

    fireEvent.keyDown(menu, { key: "ArrowDown" });
    expect(focused()).toBe("Settings");
    fireEvent.keyDown(menu, { key: "End" });
    expect(focused()).toBe("Style: Classic");
    fireEvent.keyDown(menu, { key: "ArrowDown" });
    expect(focused()).toBe("Edit profile");
    fireEvent.keyDown(menu, { key: "ArrowUp" });
    expect(focused()).toBe("Style: Classic");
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
