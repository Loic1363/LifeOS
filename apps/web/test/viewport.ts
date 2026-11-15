import { vi } from "vitest";

const WIDTH_BELOW = /\(width < (\d+)px\)/;

export const WIDE_VIEWPORT_WIDTH = 1440;

export const NARROW_VIEWPORT_WIDTH = 390;

export function setViewportWidth(width: number): void {
  window.matchMedia = (query: string): MediaQueryList => {
    const limit = WIDTH_BELOW.exec(query)?.[1];
    const viewport: Partial<MediaQueryList> = {
      matches: limit !== undefined && width < Number(limit),
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(() => false),
    };
    return viewport as MediaQueryList;
  };
}
