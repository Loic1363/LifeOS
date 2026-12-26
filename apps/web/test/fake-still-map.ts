import type { StillMapOptions } from "../src/ui/RouteMap/still-map";

export interface DrawnStillMap extends StillMapOptions {
  removed: boolean;
}

export const drawnMaps: DrawnStillMap[] = [];

const FAKE_SCALE = 10;

const drawing = { fails: false };

export function failToDrawMaps(): void {
  drawing.fails = true;
}

export function forgetDrawnMaps(): void {
  drawnMaps.length = 0;
  drawing.fails = false;
}

export function fakeStillMapModule(): {
  drawStillMap: (options: StillMapOptions) => { remove: () => void };
} {
  return {
    drawStillMap: (options) => {
      if (drawing.fails) {
        throw new Error("WebGL is not available");
      }
      const map: DrawnStillMap = { ...options, removed: false };
      drawnMaps.push(map);
      options.onView?.(({ latitude, longitude }) => ({
        x: longitude * FAKE_SCALE,
        y: -latitude * FAKE_SCALE,
      }));
      return {
        remove: () => {
          map.removed = true;
        },
      };
    },
  };
}
