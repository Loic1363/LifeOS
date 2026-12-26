import { describe, expect, it } from "vitest";
import type { BandPoint, TimePoint } from "./chart-geometry";
import {
  bandBoundsAt,
  corridorSideOf,
  splitAtCorridor,
} from "./corridor-segments";

const DAY = 86_400_000;
const START = new Date(2026, 10, 1).getTime();

const on = (day: number): Date => new Date(START + day * DAY);

const point = (day: number, value: number): TimePoint => ({
  date: on(day),
  value,
});

const FLAT_BAND: readonly BandPoint[] = [
  { date: on(0), low: 90, high: 100 },
  { date: on(10), low: 90, high: 100 },
];

function shape(segments: ReturnType<typeof splitAtCorridor>) {
  return segments.map((segment) => ({
    outside: segment.outside,
    points: segment.points.map((item) => [
      Number(((item.date.getTime() - START) / DAY).toFixed(6)),
      Number(item.value.toFixed(6)),
    ]),
  }));
}

describe("bandBoundsAt", () => {
  const sloping: readonly BandPoint[] = [
    { date: on(0), low: 100, high: 110 },
    { date: on(7), low: 93, high: 106.5 },
  ];

  it("interpolates the band between its points", () => {
    expect(bandBoundsAt(sloping, on(2))).toEqual({ low: 98, high: 109 });
  });

  it("is absent before the band starts and after it ends", () => {
    expect(bandBoundsAt(sloping, on(-1))).toBeNull();
    expect(bandBoundsAt(sloping, on(8))).toBeNull();
  });
});

describe("corridorSideOf", () => {
  const bounds = { low: 90, high: 100 };

  it("places a value above, below or inside, bounds included", () => {
    expect(corridorSideOf(100.1, bounds)).toBe("above");
    expect(corridorSideOf(89.9, bounds)).toBe("below");
    expect(corridorSideOf(100, bounds)).toBe("inside");
    expect(corridorSideOf(90, bounds)).toBe("inside");
  });

  it("has no side outside the plan period", () => {
    expect(corridorSideOf(120, null)).toBeNull();
  });
});

describe("splitAtCorridor", () => {
  it("keeps a line entirely inside as one normal segment", () => {
    const line = [point(1, 95), point(2, 98), point(3, 92)];
    expect(shape(splitAtCorridor(line, FLAT_BAND))).toEqual([
      {
        outside: false,
        points: [
          [1, 95],
          [2, 98],
          [3, 92],
        ],
      },
    ]);
  });

  it("keeps a line entirely above as one outside segment", () => {
    const line = [point(1, 101), point(2, 104), point(3, 102)];
    expect(shape(splitAtCorridor(line, FLAT_BAND))).toEqual([
      {
        outside: true,
        points: [
          [1, 101],
          [2, 104],
          [3, 102],
        ],
      },
    ]);
  });

  it("splits a line crossing twice at the interpolated crossing points", () => {
    const line = [point(0, 98), point(2, 104), point(4, 98)];
    expect(shape(splitAtCorridor(line, FLAT_BAND))).toEqual([
      {
        outside: false,
        points: [
          [0, 98],
          [0.666667, 100],
        ],
      },
      {
        outside: true,
        points: [
          [0.666667, 100],
          [2, 104],
          [3.333333, 100],
        ],
      },
      {
        outside: false,
        points: [
          [3.333333, 100],
          [4, 98],
        ],
      },
    ]);
  });

  it("marks a line below the band as outside", () => {
    const line = [point(1, 92), point(3, 86)];
    expect(shape(splitAtCorridor(line, FLAT_BAND))).toEqual([
      {
        outside: false,
        points: [
          [1, 92],
          [1.666667, 90],
        ],
      },
      {
        outside: true,
        points: [
          [1.666667, 90],
          [3, 86],
        ],
      },
    ]);
  });

  it("finds a crossing with a sloping edge", () => {
    const sloping: readonly BandPoint[] = [
      { date: on(0), low: 90, high: 100 },
      { date: on(4), low: 86, high: 96 },
    ];
    const segments = splitAtCorridor([point(0, 98), point(4, 98)], sloping);
    expect(shape(segments)).toEqual([
      {
        outside: false,
        points: [
          [0, 98],
          [2, 98],
        ],
      },
      {
        outside: true,
        points: [
          [2, 98],
          [4, 98],
        ],
      },
    ]);
  });

  it("keeps the normal colour before the plan start, and changes it on the start day", () => {
    const band: readonly BandPoint[] = [
      { date: on(2), low: 90, high: 100 },
      { date: on(10), low: 90, high: 100 },
    ];
    const line = [point(0, 120), point(1, 118), point(4, 116)];
    expect(shape(splitAtCorridor(line, band))).toEqual([
      {
        outside: false,
        points: [
          [0, 120],
          [1, 118],
          [2, 117.333333],
        ],
      },
      {
        outside: true,
        points: [
          [2, 117.333333],
          [4, 116],
        ],
      },
    ]);
  });

  it("keeps the normal colour after the target date", () => {
    const line = [point(9, 105), point(12, 105)];
    expect(shape(splitAtCorridor(line, FLAT_BAND))).toEqual([
      {
        outside: true,
        points: [
          [9, 105],
          [10, 105],
        ],
      },
      {
        outside: false,
        points: [
          [10, 105],
          [12, 105],
        ],
      },
    ]);
  });

  it("keeps the whole line normal without a band", () => {
    const line = [point(0, 120), point(1, 118)];
    expect(splitAtCorridor(line, [])).toEqual([
      { outside: false, points: line },
    ]);
  });
});

describe("splitAtCorridor above the corridor only", () => {
  it("marks the parts above the corridor and leaves the parts below it inside", () => {
    const line = [point(0, 95), point(2, 105), point(4, 95), point(6, 85)];

    expect(shape(splitAtCorridor(line, FLAT_BAND, ["above"]))).toEqual([
      {
        outside: false,
        points: [
          [0, 95],
          [1, 100],
        ],
      },
      {
        outside: true,
        points: [
          [1, 100],
          [2, 105],
          [3, 100],
        ],
      },
      {
        outside: false,
        points: [
          [3, 100],
          [4, 95],
          [5, 90],
          [6, 85],
        ],
      },
    ]);
  });

  it("marks a single point above the corridor and not one below it", () => {
    expect(
      splitAtCorridor([point(3, 102)], FLAT_BAND, ["above"])[0]?.outside,
    ).toBe(true);
    expect(
      splitAtCorridor([point(3, 88)], FLAT_BAND, ["above"])[0]?.outside,
    ).toBe(false);
  });

  it("keeps marking both sides by default", () => {
    expect(splitAtCorridor([point(3, 88)], FLAT_BAND)[0]?.outside).toBe(true);
  });
});
