import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  type FakeCanvases,
  installFakeCanvases,
  installFakeImages,
} from "../../../test/fake-canvas";
import { applyTheme, lightTheme } from "../../style";
import { drawBadge } from "../pixel/badges";
import { readPixelPalette } from "../pixel/canvas";
import type { PixelGrid } from "../pixel/grid";
import { PixelBadge } from "./PixelBadge";

let canvases: FakeCanvases;

beforeEach(() => {
  canvases = installFakeCanvases();
  applyTheme(lightTheme, document.documentElement);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const canvasOf = (host: HTMLElement): HTMLCanvasElement => {
  const canvas = host.querySelector("canvas");
  if (canvas === null) {
    throw new Error("no canvas");
  }
  return canvas;
};

function paintedLike(
  host: HTMLElement,
  expected: PixelGrid,
  scale: number,
): void {
  const canvas = canvasOf(host);
  const palette = readPixelPalette(canvas);
  const wanted = new Map<string, string>();
  expected.each((x, y, color) => {
    wanted.set(`${String(x)},${String(y)}`, palette[color]);
  });
  expect(canvases.contextOf(canvas).pixels(scale)).toEqual(wanted);
}

describe("PixelBadge", () => {
  it("draws the frame of the tier and the pictogram of the family", () => {
    render(
      <PixelBadge
        category="running"
        tier="gold"
        family="longest-run"
        scale={2}
        label="Longest run, gold"
      />,
    );
    const host = screen.getByRole("img", { name: "Longest run, gold" });
    expect([canvasOf(host).width, canvasOf(host).height]).toEqual([64, 64]);
    expect(host).toHaveAttribute("data-locked", "false");
    paintedLike(
      host,
      drawBadge({ category: "running", tier: "gold", family: "longest-run" }),
      2,
    );
  });

  it("draws a locked badge in greys only", () => {
    render(
      <PixelBadge
        category="drinks"
        tier="silver"
        family="water-days"
        scale={4}
        label="Water days, locked"
        locked
      />,
    );
    const host = screen.getByRole("img", { name: "Water days, locked" });
    expect(host).toHaveAttribute("data-locked", "true");
    const { illustration, surface } = lightTheme.color;
    const colors = new Set(
      canvases.contextOf(canvasOf(host)).pixels(4).values(),
    );
    expect([...colors].sort()).toEqual(
      [illustration.shade, illustration.tone, surface.raised].sort(),
    );
    paintedLike(
      host,
      drawBadge({
        category: "drinks",
        tier: "silver",
        family: "water-days",
        locked: true,
      }),
      4,
    );
  });

  it("draws the fallback pictogram for a family it does not know", () => {
    render(
      <PixelBadge
        category="logging"
        tier="bronze"
        family="a-new-family"
        scale={2}
        label="New"
      />,
    );
    paintedLike(
      screen.getByRole("img", { name: "New" }),
      drawBadge({
        category: "logging",
        tier: "bronze",
        family: "a-new-family",
      }),
      2,
    );
  });

  it("uses drawn files for the frame and the pictogram, faded when locked", async () => {
    const frame = "/api/artwork/files/badges/frames/gym-gold.png?v=2";
    const pictogram = "/api/artwork/files/badges/pictograms/best-set.svg?v=2";
    installFakeImages({
      [frame]: { width: 32, height: 32 },
      [pictogram]: { width: 32, height: 32 },
    });
    render(
      <PixelBadge
        category="gym"
        tier="gold"
        family="best-set"
        scale={2}
        label="Best set"
        locked
        artwork={
          new Map([
            ["badges/frames/gym-gold.png", frame],
            ["badges/pictograms/best-set.svg", pictogram],
          ])
        }
      />,
    );
    await act(async () => {
      await Promise.resolve();
    });
    const painted = canvases.contextOf(
      canvasOf(screen.getByRole("img", { name: "Best set" })),
    );
    expect(painted.fills()).toEqual([]);
    expect(painted.images()).toHaveLength(2);
    const faded = canvases
      .scratchContexts()
      .filter((scratch) => scratch.calls.some((call) => call.kind === "put"));
    expect(faded).toHaveLength(2);
  });
});
