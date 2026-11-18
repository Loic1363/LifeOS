import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  type FakeCanvases,
  installFakeCanvases,
  installFakeImages,
} from "../../../test/fake-canvas";
import { applyTheme, lightTheme } from "../../style";
import { readPixelPalette } from "../pixel/canvas";
import { CHEST_OPEN_FRAME, drawChest, drawCoin } from "../pixel/chest";
import type { PixelGrid } from "../pixel/grid";
import { PixelCoin } from "../PixelCoin/PixelCoin";
import { PixelChest } from "./PixelChest";

let canvases: FakeCanvases;

beforeEach(() => {
  canvases = installFakeCanvases();
  applyTheme(lightTheme, document.documentElement);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const canvasOf = (host: Element): HTMLCanvasElement => {
  const canvas = host.querySelector("canvas");
  if (canvas === null) {
    throw new Error("no canvas");
  }
  return canvas;
};

function paintedLike(host: Element, expected: PixelGrid, scale: number): void {
  const canvas = canvasOf(host);
  const palette = readPixelPalette(canvas);
  const wanted = new Map<string, string>();
  expected.each((x, y, color) => {
    wanted.set(`${String(x)},${String(y)}`, palette[color]);
  });
  expect(canvases.contextOf(canvas).pixels(scale)).toEqual(wanted);
}

describe("PixelChest", () => {
  it("draws the cell of its frame at a whole-number scale", () => {
    render(<PixelChest frame={0} scale={6} label="A closed chest" />);
    const host = screen.getByRole("img", { name: "A closed chest" });

    expect([canvasOf(host).width, canvasOf(host).height]).toEqual([192, 192]);
    expect(host).toHaveAttribute("data-frame", "0");
    paintedLike(host, drawChest(0), 6);
  });

  it("draws the open chest in the greys of the theme", () => {
    render(<PixelChest frame={CHEST_OPEN_FRAME} scale={2} label="Open" />);
    const host = screen.getByRole("img", { name: "Open" });
    const { illustration, surface } = lightTheme.color;
    const colors = new Set(
      canvases.contextOf(canvasOf(host)).pixels(2).values(),
    );

    paintedLike(host, drawChest(CHEST_OPEN_FRAME), 2);
    expect([...colors].sort()).toEqual(
      [
        illustration.detail,
        illustration.dark,
        illustration.shade,
        illustration.tone,
        illustration.ground,
        surface.raised,
      ].sort(),
    );
  });

  it("follows its frame", () => {
    const { rerender } = render(
      <PixelChest frame={1} scale={2} label="Chest" />,
    );
    rerender(<PixelChest frame={3} scale={2} label="Chest" />);
    const host = screen.getByRole("img", { name: "Chest" });

    expect(host).toHaveAttribute("data-frame", "3");
    paintedLike(host, drawChest(3), 2);
  });

  it("uses a drawn sheet, cell by cell", async () => {
    const sheet = "/api/artwork/files/chest/chest.png?v=3";
    installFakeImages({ [sheet]: { width: 160, height: 32 } });
    render(
      <PixelChest
        frame={2}
        scale={2}
        label="Drawn chest"
        artwork={new Map([["chest/chest.png", sheet]])}
      />,
    );
    await act(async () => {
      await Promise.resolve();
    });
    const painted = canvases.contextOf(
      canvasOf(screen.getByRole("img", { name: "Drawn chest" })),
    );

    expect(painted.fills()).toEqual([]);
    expect(painted.images()).toHaveLength(1);
  });
});

describe("PixelCoin", () => {
  it("draws the coin as a decoration, without a name", () => {
    const { container } = render(<PixelCoin scale={1} />);
    const host = container.querySelector('[data-picture="coin"]');

    expect(host).not.toBeNull();
    expect(screen.queryByRole("img")).toBeNull();
    paintedLike(host ?? container, drawCoin(), 1);
    expect([canvasOf(container).width, canvasOf(container).height]).toEqual([
      16, 16,
    ]);
  });

  it("uses a drawn coin", async () => {
    const coin = "/api/artwork/files/chest/coin.png?v=1";
    installFakeImages({ [coin]: { width: 16, height: 16 } });
    const { container } = render(
      <PixelCoin scale={2} artwork={new Map([["chest/coin.png", coin]])} />,
    );
    await act(async () => {
      await Promise.resolve();
    });
    const painted = canvases.contextOf(canvasOf(container));

    expect(painted.fills()).toEqual([]);
    expect(painted.images()).toHaveLength(1);
  });
});
