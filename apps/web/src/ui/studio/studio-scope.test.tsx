import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  NARROW_VIEWPORT_WIDTH,
  setViewportWidth,
} from "../../../test/viewport";
import {
  studioDarkColors,
  studioWideDarkColors,
} from "../../style/studio/studio-tokens";
import { themeRegistry } from "../../style";
import { ThemeProvider } from "../theme/ThemeProvider";
import { studioSpanAt } from "./studio-span";
import { StudioPopover } from "./StudioPopover";
import { StudioScope } from "./StudioScope";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("the widths of the window", () => {
  it("give two wide columns from 1144 px on, two narrow ones from 900 px on, and one below", () => {
    expect(
      [1688, 1144, 1143, 900, 899, 508].map((width) =>
        studioSpanAt(width, false),
      ),
    ).toEqual(["wide", "wide", "regular", "regular", "single", "single"]);
    expect(studioSpanAt(1688, true)).toBe("phone");
    expect(studioSpanAt(0, false)).toBe("wide");
  });
});

describe("the Studio scope", () => {
  it("gives its content the Studio tokens of the active theme, and only there", () => {
    const dark = themeRegistry.resolve("default-dark");
    render(
      <ThemeProvider theme={dark}>
        <StudioScope>
          <p>inside</p>
        </StudioScope>
      </ThemeProvider>,
    );
    const scope = screen.getByText("inside").parentElement;

    expect(scope?.style.getPropertyValue("--studio-color-window")).toBe(
      studioWideDarkColors.window,
    );
    expect(scope?.style.getPropertyValue("--color-surface-raised")).toBe(
      studioWideDarkColors.raised,
    );
    expect(
      document.documentElement.style.getPropertyValue("--studio-color-window"),
    ).toBe("");
    expect(
      document.documentElement.style.getPropertyValue("--color-surface-raised"),
    ).toBe(dark.color.surface.raised);
  });
});

describe("the Studio scope on the phone", () => {
  it("keeps the colors of the phone", () => {
    setViewportWidth(NARROW_VIEWPORT_WIDTH);
    render(
      <ThemeProvider theme={themeRegistry.resolve("default-dark")}>
        <StudioScope>
          <p>inside</p>
        </StudioScope>
      </ThemeProvider>,
    );

    expect(
      screen
        .getByText("inside")
        .parentElement?.style.getPropertyValue("--studio-color-window"),
    ).toBe(studioDarkColors.window);
  });
});

describe("the popover of a toolbar button", () => {
  it("takes the focus and closes on Escape and on a click outside", () => {
    const onClose = vi.fn();
    render(
      <StudioPopover label="Pick" onClose={onClose}>
        <input aria-label="Day" />
      </StudioPopover>,
    );

    expect(screen.getByRole("dialog", { name: "Pick" })).toBeVisible();
    expect(screen.getByLabelText("Day")).toHaveFocus();
    fireEvent.keyDown(document, { key: "Escape" });
    fireEvent.click(screen.getByTestId("popover-outside"));
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
