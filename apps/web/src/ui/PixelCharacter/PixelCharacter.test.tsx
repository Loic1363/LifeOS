import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  type FakeCanvases,
  installFakeCanvases,
  installFakeImages,
} from "../../../test/fake-canvas";
import {
  applyTheme,
  defaultScale,
  defaultTheme,
  mediaQueriesOf,
} from "../../style";
import {
  type CharacterTraits,
  RESTING_TRAITS,
  drawCharacterCell,
} from "../pixel/character";
import type { PixelGrid } from "../pixel/grid";
import { drawSceneCell } from "../pixel/scenes";
import { PixelCharacter } from "./PixelCharacter";

const { spriteMilliseconds } = defaultScale;
const mediaQueries = mediaQueriesOf(defaultScale.breakpointsPx);

const AVERAGE: CharacterTraits = { ...RESTING_TRAITS, sleep: 1, learning: 1 };
const LABEL = "Stage 4 of 7, gathering fruit";

let canvases: FakeCanvases;

function preferReducedMotion(reduced: boolean): void {
  const widthQueries = window.matchMedia.bind(window);
  window.matchMedia = (query: string): MediaQueryList =>
    query === mediaQueries.reducedMotion
      ? ({
          matches: reduced,
          media: query,
          addEventListener: vi.fn(),
          removeEventListener: vi.fn(),
        } as unknown as MediaQueryList)
      : widthQueries(query);
}

beforeEach(() => {
  vi.useFakeTimers();
  canvases = installFakeCanvases();
  applyTheme(defaultTheme, document.documentElement);
});

afterEach(() => {
  vi.useRealTimers();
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
  const palette = defaultTheme.color.pixel;
  const wanted = new Map<string, string>();
  expected.each((x, y, color) => {
    wanted.set(`${String(x)},${String(y)}`, palette[color]);
  });
  expect(canvases.contextOf(canvas).pixels(scale)).toEqual(wanted);
}

const tick = (milliseconds: number): void => {
  act(() => {
    vi.advanceTimersByTime(milliseconds);
  });
};

describe("PixelCharacter", () => {
  it("draws the stage on a canvas of 48 pixels times the scale", () => {
    render(
      <PixelCharacter stage={4} traits={AVERAGE} scale={8} label={LABEL} />,
    );
    const host = screen.getByRole("button", { name: LABEL });
    const canvas = canvasOf(host);
    expect([canvas.width, canvas.height]).toEqual([384, 384]);
    expect(canvas).toHaveAttribute("aria-hidden", "true");
    paintedLike(host, drawCharacterCell({ stage: 4, traits: AVERAGE }), 8);
  });

  it("is 64 pixels wide with its scene, and rounds the scale to a whole number", () => {
    render(
      <PixelCharacter
        stage={7}
        traits={AVERAGE}
        scale={2.6}
        label={LABEL}
        withScene
      />,
    );
    const host = screen.getByRole("button", { name: LABEL });
    expect([canvasOf(host).width, canvasOf(host).height]).toEqual([192, 144]);
    paintedLike(host, drawSceneCell({ stage: 7, traits: AVERAGE }), 3);
  });

  it("plays the idle loop, one frame every 400 ms", () => {
    render(
      <PixelCharacter stage={5} traits={AVERAGE} scale={2} label={LABEL} />,
    );
    const host = screen.getByRole("button", { name: LABEL });
    expect(host).toHaveAttribute("data-animation", "idle");
    expect(host).toHaveAttribute("data-frame", "0");
    tick(spriteMilliseconds.idleFrame * 2);
    expect(host).toHaveAttribute("data-frame", "2");
    paintedLike(
      host,
      drawCharacterCell({ stage: 5, traits: AVERAGE, frame: 2 }),
      2,
    );
    tick(spriteMilliseconds.idleFrame * 6);
    expect(host).toHaveAttribute("data-frame", "0");
  });

  it("walks at the speed of the activity trait while the mouse is over it", () => {
    const brisk = { ...AVERAGE, activity: 2 } as const;
    render(<PixelCharacter stage={6} traits={brisk} scale={2} label={LABEL} />);
    const host = screen.getByRole("button", { name: LABEL });
    tick(spriteMilliseconds.idleFrame);
    fireEvent.pointerEnter(host, { pointerType: "mouse" });
    expect(host).toHaveAttribute("data-animation", "walk");
    expect(host).toHaveAttribute("data-frame", "0");
    tick(spriteMilliseconds.walkFrame[2] * 3);
    expect(host).toHaveAttribute("data-frame", "3");
    paintedLike(
      host,
      drawCharacterCell({
        stage: 6,
        traits: brisk,
        animation: "walk",
        frame: 3,
      }),
      2,
    );
    fireEvent.pointerLeave(host, { pointerType: "mouse" });
    expect(host).toHaveAttribute("data-animation", "idle");
    expect(host).toHaveAttribute("data-frame", "0");
  });

  it("walks slower when the activity is low", () => {
    const slow = { ...AVERAGE, activity: 0 } as const;
    render(<PixelCharacter stage={6} traits={slow} scale={2} label={LABEL} />);
    const host = screen.getByRole("button", { name: LABEL });
    fireEvent.pointerEnter(host, { pointerType: "mouse" });
    tick(spriteMilliseconds.walkFrame[2] * 3);
    expect(host).toHaveAttribute("data-frame", "1");
  });

  it("walks while it has the keyboard focus", () => {
    render(
      <PixelCharacter stage={6} traits={AVERAGE} scale={2} label={LABEL} />,
    );
    const host = screen.getByRole("button", { name: LABEL });
    act(() => {
      host.focus();
    });
    expect(host).toHaveAttribute("data-animation", "walk");
    act(() => {
      host.blur();
    });
    expect(host).toHaveAttribute("data-animation", "idle");
  });

  it("starts and stops walking on a tap, and ignores the touch as a hover", () => {
    render(
      <PixelCharacter stage={6} traits={AVERAGE} scale={2} label={LABEL} />,
    );
    const host = screen.getByRole("button", { name: LABEL });
    fireEvent.pointerEnter(host, { pointerType: "touch" });
    expect(host).toHaveAttribute("data-animation", "idle");
    fireEvent.click(host);
    expect(host).toHaveAttribute("data-animation", "walk");
    expect(host).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(host);
    expect(host).toHaveAttribute("data-animation", "idle");
    expect(host).toHaveAttribute("aria-pressed", "false");
  });

  it("rests on one still frame under reduced motion", () => {
    preferReducedMotion(true);
    render(
      <PixelCharacter stage={6} traits={AVERAGE} scale={2} label={LABEL} />,
    );
    const host = screen.getByRole("button", { name: LABEL });
    fireEvent.pointerEnter(host, { pointerType: "mouse" });
    fireEvent.click(host);
    tick(spriteMilliseconds.idleFrame * 3);
    expect(host).toHaveAttribute("data-animation", "idle");
    expect(host).toHaveAttribute("data-frame", "0");
    expect(vi.getTimerCount()).toBe(0);
    paintedLike(host, drawCharacterCell({ stage: 6, traits: AVERAGE }), 2);
  });

  it("uses one timer, cleared when it leaves the page", () => {
    const { unmount } = render(
      <PixelCharacter stage={6} traits={AVERAGE} scale={2} label={LABEL} />,
    );
    expect(vi.getTimerCount()).toBe(1);
    fireEvent.click(screen.getByRole("button", { name: LABEL }));
    expect(vi.getTimerCount()).toBe(1);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("draws the next stage as a still grey outline that is not a control", () => {
    render(
      <PixelCharacter
        stage={5}
        traits={AVERAGE}
        scale={3}
        label="Next stage"
        outline
        withScene
      />,
    );
    const host = screen.getByRole("img", { name: "Next stage" });
    expect(screen.queryByRole("button")).toBeNull();
    expect(canvasOf(host).width).toBe(144);
    expect(vi.getTimerCount()).toBe(0);
    paintedLike(
      host,
      drawCharacterCell({
        stage: 5,
        traits: RESTING_TRAITS,
        ground: false,
      }).flat("tone"),
      3,
    );
  });

  it("draws a file from the artwork folder instead of the generated stage", async () => {
    const stageUrl = "/api/artwork/files/character/stage-4.png?v=7";
    installFakeImages({ [stageUrl]: { width: 384, height: 48 } });
    render(
      <PixelCharacter
        stage={4}
        traits={AVERAGE}
        scale={2}
        label={LABEL}
        artwork={new Map([["character/stage-4.png", stageUrl]])}
      />,
    );
    const host = screen.getByRole("button", { name: LABEL });
    const painted = canvases.contextOf(canvasOf(host));
    expect(painted.calls).toEqual([]);
    await act(async () => {
      await Promise.resolve();
    });
    expect(painted.images()).toEqual([
      expect.objectContaining({ box: [0, 0, 48, 48, 0, 0, 96, 96] }),
    ]);
    expect((painted.images()[0]?.source as { src: string }).src).toBe(stageUrl);
    tick(spriteMilliseconds.idleFrame * 2);
    expect(painted.images()[0]?.box).toEqual([96, 0, 48, 48, 0, 0, 96, 96]);
    const generated = drawCharacterCell({ stage: 4, traits: AVERAGE }).count();
    expect(painted.fills().length).toBeLessThan(generated / 2);
  });

  it("keeps the generated drawing when the file cannot be loaded", async () => {
    installFakeImages({});
    render(
      <PixelCharacter
        stage={4}
        traits={AVERAGE}
        scale={2}
        label={LABEL}
        artwork={new Map([["character/stage-4.png", "/missing.png"]])}
      />,
    );
    await act(async () => {
      await Promise.resolve();
    });
    paintedLike(
      screen.getByRole("button", { name: LABEL }),
      drawCharacterCell({ stage: 4, traits: AVERAGE }),
      2,
    );
  });
});
