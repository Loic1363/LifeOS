import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { rulesOf } from "../../../test/css-rules";
import { amountMarkOf, drinksMarkOf, sleepLevelMarkOf } from "./chart-marks";
import { DayMatrix, type MatrixDay } from "./DayMatrix";
import matrixStyles from "./DayMatrix.module.css?raw";
import {
  dayAt,
  loupeRingOf,
  matrixLayoutOf,
  monthLabelsOf,
} from "./matrix-layout";

const partsNamed = (name: string): HTMLElement[] => [
  ...document.querySelectorAll<HTMLElement>(`[data-part="${name}"]`),
];

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const DAYS: readonly MatrixDay[] = Array.from({ length: 10 }, (_, index) => ({
  key: `day-${String(index)}`,
  title: `Day ${String(index)}`,
  month: index < 4 ? "Aug" : "Sep",
  mark: index === 2 ? "missing" : index === 3 ? "zero" : "amount-two",
  valueText:
    index === 2 ? "Not logged" : index === 3 ? "0 cl" : `${String(index)} L`,
  detail: index === 9 ? "half of it soda" : undefined,
}));

const matrix = (days = DAYS) => (
  <DayMatrix
    titleFrom={(first) => `Every day since ${first?.title ?? "never"}`}
    summaryOf={(shown) => `${String(shown.length)} days.`}
    days={days}
    firstRow={4}
    weekdays={WEEKDAYS}
    legend={{
      label: "Meaning of the squares",
      entries: [
        { before: "Less", marks: ["zero", "amount-two"], label: "More" },
        { marks: ["missing"], label: "Not logged" },
      ],
    }}
    emptyMessage="Not enough days yet"
  />
);

describe("the levels of a day", () => {
  it("are counted for drinks, three or more being the strongest", () => {
    expect([0, 1, 2, 3, 12].map(drinksMarkOf)).toEqual([
      "free",
      "drinks-one",
      "drinks-two",
      "drinks-three",
      "drinks-three",
    ]);
  });

  it("are quarters of the highest day for an amount, with zero apart", () => {
    expect(
      [0, 1, 25, 26, 50, 75, 100].map((v) => amountMarkOf(v, 100)),
    ).toEqual([
      "zero",
      "amount-one",
      "amount-one",
      "amount-two",
      "amount-two",
      "amount-three",
      "amount-four",
    ]);
    expect(amountMarkOf(0, 0)).toBe("zero");
  });
});

describe("the layout of the matrix", () => {
  it("fits a full year in the width of the page, without hiding a day", () => {
    for (const width of [530, 836, 1114]) {
      const layout = matrixLayoutOf({
        days: 365,
        firstRow: 6,
        width,
        onPhone: false,
      });
      expect(layout.hiddenDays).toBe(0);
      expect(layout.weeks).toBe(53);
      expect(36 + layout.weeks * layout.pitch - layout.gap).toBeLessThanOrEqual(
        width,
      );
    }
  });

  it("keeps the squares moderate when there are few weeks", () => {
    const few = { days: 20, firstRow: 0, width: 1114, onPhone: false };
    expect(matrixLayoutOf(few).pitch).toBe(49);
    expect(matrixLayoutOf({ ...few, days: 120 }).pitch).toBe(49);
  });

  it("shows on the phone the latest whole weeks that fit", () => {
    const layout = matrixLayoutOf({
      days: 120,
      firstRow: 6,
      width: 358,
      onPhone: true,
    });
    expect(layout).toMatchObject({ weeks: 17, hiddenDays: 1, firstRow: 0 });
    expect(layout.cell).toBeGreaterThanOrEqual(15);
    expect(36 + layout.weeks * layout.pitch - layout.gap).toBeLessThanOrEqual(
      358,
    );
  });

  it("finds the day of a square, and none before the first or after the last", () => {
    expect(dayAt({ week: 0, row: 4 }, 4, 10)).toBe(0);
    expect(dayAt({ week: 1, row: 0 }, 4, 10)).toBe(3);
    expect(dayAt({ week: 0, row: 3 }, 4, 10)).toBeNull();
    expect(dayAt({ week: 1, row: 7 }, 4, 10)).toBeNull();
    expect(dayAt({ week: 2, row: 0 }, 4, 10)).toBeNull();
  });

  it("names a month over the week it starts in, and leaves out a name without room", () => {
    const months = DAYS.map(({ month }) => month);
    expect(monthLabelsOf(months, { firstRow: 4, pitch: 49 }, 7)).toEqual([
      { week: 0, label: "Aug" },
      { week: 1, label: "Sep" },
    ]);
    expect(monthLabelsOf(months, { firstRow: 4, pitch: 19 }, 7)).toEqual([
      { week: 1, label: "Sep" },
    ]);
  });
});

describe("DayMatrix", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("draws one square a day, the last one being today, and a legend", () => {
    render(matrix());
    const squares = partsNamed("matrix-day");

    expect(squares).toHaveLength(10);
    expect(
      squares.map((square) => square.dataset["today"]).indexOf("true"),
    ).toBe(9);
    expect([squares[2], squares[3]].map((s) => s?.dataset["mark"])).toEqual([
      "missing",
      "zero",
    ]);
    expect(
      screen.getByRole("figure", { name: "Every day since Day 0" }),
    ).toBeVisible();
    expect(
      screen.getByRole("list", { name: "Meaning of the squares" }),
    ).toHaveTextContent("LessMoreNot logged");
    for (const name of WEEKDAYS) {
      expect(screen.getByText(name)).toBeInTheDocument();
    }
  });

  it("names in its title the first day it shows when the width drops whole weeks", () => {
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(45);
    render(matrix());

    expect(
      partsNamed("matrix-day").map((square) => square.dataset["today"]),
    ).toEqual(["false", "false", "false", "false", "false", "false", "true"]);
    expect(
      screen.getByRole("figure", { name: "Every day since Day 3" }),
    ).toBeVisible();
    expect(
      screen.getByRole("slider", { name: "Every day since Day 3, day by day" }),
    ).toHaveAccessibleDescription("7 days.");
  });

  it("reads day by day up and down, and week by week left and right", () => {
    render(matrix());
    const reader = screen.getByRole("slider", {
      name: "Every day since Day 0, day by day",
    });
    const press = (key: string): string => {
      fireEvent.keyDown(reader, { key });
      return reader.getAttribute("aria-valuetext") ?? "";
    };

    expect(reader).toHaveAccessibleDescription("10 days.");
    expect(reader).toHaveAttribute(
      "aria-valuetext",
      "Day 9: 9 L · half of it soda",
    );
    fireEvent.focus(reader);
    expect(partsNamed("matrix-active")).toHaveLength(1);
    expect(press("ArrowLeft")).toBe("Day 2: Not logged");
    expect(press("ArrowLeft")).toBe("Day 2: Not logged");
    expect(press("ArrowDown")).toBe("Day 3: 0 cl");
    expect(press("ArrowUp")).toBe("Day 2: Not logged");
    expect(press("ArrowRight")).toBe("Day 9: 9 L · half of it soda");
    expect(press("ArrowRight")).toBe("Day 9: 9 L · half of it soda");
    expect(press("Home")).toBe("Day 0: 0 L");
    expect(press("End")).toBe("Day 9: 9 L · half of it soda");
    fireEvent.blur(reader);
    expect(partsNamed("matrix-active")).toHaveLength(0);
  });

  it("shows the box of every square under the pointer, and none beside them", () => {
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(1114);
    render(matrix());
    const reader = screen.getByRole("slider");
    const pointAt = (week: number, row: number): void => {
      fireEvent.pointerMove(reader, {
        clientX: week * 49 + 10,
        clientY: row * 49 + 10,
      });
    };

    DAYS.forEach((day, index) => {
      pointAt(Math.floor((index + 4) / 7), (index + 4) % 7);
      expect(screen.getByText(day.title)).toBeInTheDocument();
      expect(screen.getByText(day.title).nextElementSibling).toHaveTextContent(
        day.valueText,
      );
    });
    pointAt(0, 0);
    expect(partsNamed("matrix-active")).toHaveLength(0);
    vi.restoreAllMocks();
  });

  it("keeps the box after a touch, and removes it when the mouse leaves", () => {
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(1114);
    render(matrix());
    const reader = screen.getByRole("slider");

    fireEvent.pointerDown(reader, { clientX: 10, clientY: 5 * 49 });
    expect(partsNamed("matrix-active")).toHaveLength(1);
    fireEvent(
      reader,
      Object.assign(new MouseEvent("pointerout", { bubbles: true }), {
        pointerType: "touch",
      }),
    );
    expect(partsNamed("matrix-active")).toHaveLength(1);
    fireEvent.pointerLeave(reader);
    expect(partsNamed("matrix-active")).toHaveLength(0);
    vi.restoreAllMocks();
  });

  it("says when there is too little to draw", () => {
    render(matrix(DAYS.slice(0, 1)));

    expect(screen.getByText("Not enough days yet")).toBeVisible();
    expect(screen.queryByRole("slider")).toBeNull();
    expect(screen.queryByRole("list")).toBeNull();
  });
});

describe("the markers of a matrix", () => {
  const marked: readonly MatrixDay[] = DAYS.map((day, index) =>
    index === 4
      ? { ...day, marker: "star", detail: "Christmas · 3 drinks" }
      : index === 6
        ? { ...day, marker: "glass", detail: "2 drinks" }
        : day,
  );

  it("draw one icon in the corner of each marked square, and none elsewhere", () => {
    render(matrix(marked));
    const squares = partsNamed("matrix-day");

    expect(squares.map((square) => square.dataset["marked"] ?? null)).toEqual([
      null,
      null,
      null,
      null,
      "true",
      null,
      "true",
      null,
      null,
      null,
    ]);
    expect(
      partsNamed("night-marker").map((icon) => icon.dataset["marker"]),
    ).toEqual(["star", "glass"]);
    expect(squares[4]?.querySelector("svg")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });

  it("put every reason in the box of the square", () => {
    render(matrix(marked));
    const reader = screen.getByRole("slider");
    fireEvent.focus(reader);
    fireEvent.keyDown(reader, { key: "Home" });
    for (let step = 0; step < 4; step += 1) {
      fireEvent.keyDown(reader, { key: "ArrowDown" });
    }

    expect(reader).toHaveAttribute(
      "aria-valuetext",
      "Day 4: 4 L · Christmas · 3 drinks",
    );
  });

  it("move the legend into the box of the i when the header reveals its figures", () => {
    render(
      <DayMatrix
        titleFrom={() => "Score every night"}
        summaryOf={() => "10 nights."}
        days={marked}
        firstRow={0}
        weekdays={WEEKDAYS}
        legend={{
          label: "Score every night",
          entries: [{ marks: [sleepLevelMarkOf(1)], label: "Under 60" }],
        }}
        revealed={{
          figures: [{ key: "best", label: "best", value: "87" }],
          spoken: ["Best 87"],
          infoLabel: "Key of the squares",
          markers: [
            { marker: "star", label: "Public holiday or eve" },
            { marker: "glass", label: "Alcoholic drinks" },
          ],
        }}
        emptyMessage="Not enough days yet"
      />,
    );

    expect(
      screen.queryByRole("list", { name: "Score every night" }),
    ).toBeNull();
    fireEvent.focus(screen.getByRole("button", { name: "Key of the squares" }));
    expect(screen.getByRole("note")).toHaveTextContent(
      "Under 60Public holiday or eveAlcoholic drinks",
    );
  });

  it("sit on the corner as a badge, the text color on a halo of the panel, and fade in after the squares unless motion is reduced", () => {
    const rules = rulesOf(matrixStyles);
    const marker = rules.find(
      ({ selector, media }) => selector === ".marker" && media.length === 0,
    )?.body;

    expect(marker).toContain(
      "top: calc(var(--studio-size-marker-outset) * -1)",
    );
    expect(marker).toContain(
      "right: calc(var(--studio-size-marker-outset) * -1)",
    );
    expect(marker).toContain("width: var(--studio-size-marker)");
    expect(marker).toContain("padding: var(--studio-size-marker-halo)");
    expect(marker).toContain(
      "background: var(--studio-color-matrix-marker-halo)",
    );
    expect(marker).toContain("color: var(--studio-color-matrix-marker-icon)");
    expect(
      rules.filter(({ selector }) => selector.includes(" .marker")),
    ).toEqual([]);
    const fading = rules.filter(({ body }) => body.includes("animation"));
    expect(fading.map(({ selector }) => selector)).toEqual([".marker"]);
    expect(fading[0]?.media).toEqual([
      "@media (prefers-reduced-motion: no-preference)",
    ]);
    expect(fading[0]?.body).toContain("var(--studio-motion-marker-fade)");
    expect(fading[0]?.body).toContain("var(--studio-motion-marker-fade-delay)");
  });
});

describe("the loupe of a matrix", () => {
  const WEEKS: readonly MatrixDay[] = Array.from(
    { length: 21 },
    (_, index) => ({
      key: `night-${String(index)}`,
      title: `Night ${String(index)}`,
      month: "Dec",
      mark: "sleep-two",
      valueText: "7 h",
      detail: index === 13 ? "Day off" : undefined,
    }),
  );

  const loupe = (on: boolean) => (
    <DayMatrix
      titleFrom={() => "Hours every night"}
      summaryOf={() => "21 nights."}
      days={WEEKS}
      firstRow={0}
      weekdays={WEEKDAYS}
      loupe={on}
      emptyMessage="Not enough nights"
    />
  );

  const ringsOf = (): (string | undefined)[] =>
    partsNamed("matrix-day").map((square) => square.dataset["ring"]);

  it("measures each ring as the steps to the square pointed at, the diagonals included, two rings at most", () => {
    const focus = { week: 1, row: 3 };

    expect(loupeRingOf({ week: 1, row: 3 }, focus)).toBe(0);
    expect(loupeRingOf({ week: 0, row: 2 }, focus)).toBe(1);
    expect(loupeRingOf({ week: 2, row: 4 }, focus)).toBe(1);
    expect(loupeRingOf({ week: 3, row: 1 }, focus)).toBe(2);
    expect(loupeRingOf({ week: 1, row: 6 }, focus)).toBeUndefined();
    expect(loupeRingOf({ week: 1, row: 3 }, null)).toBeUndefined();
  });

  it("rings the square chosen with the keyboard and its neighbours, shows its box, and leaves them all when it goes", () => {
    render(loupe(true));
    const reader = screen.getByRole("slider");

    expect(ringsOf().every((ring) => ring === undefined)).toBe(true);
    fireEvent.focus(reader);
    fireEvent.keyDown(reader, { key: "ArrowLeft" });

    const rings = ringsOf();
    expect(rings[13]).toBe("0");
    expect([rings[5], rings[6], rings[12], rings[19], rings[20]]).toEqual([
      "1",
      "1",
      "1",
      "1",
      "1",
    ]);
    expect([rings[4], rings[11], rings[18]]).toEqual(["2", "2", "2"]);
    expect(rings[0]).toBeUndefined();
    expect(screen.getByText("Night 13")).toBeInTheDocument();
    expect(screen.getByText("Day off")).toBeInTheDocument();

    fireEvent.blur(reader);
    expect(ringsOf().every((ring) => ring === undefined)).toBe(true);
  });

  it("rings a tapped square too, and nothing in a matrix without the loupe", () => {
    const { unmount } = render(loupe(true));
    fireEvent.pointerDown(screen.getByRole("slider"), {
      pointerType: "touch",
      clientX: 1,
      clientY: 1,
    });
    expect(ringsOf()[0]).toBe("0");
    unmount();

    render(loupe(false));
    const reader = screen.getByRole("slider");
    fireEvent.focus(reader);
    expect(ringsOf().every((ring) => ring === undefined)).toBe(true);
  });

  it("scales the square to 1.32, its neighbours to 1.14 and the next ring to 1.05 in 180 ms, the square pointed at on top, and nothing with reduced motion", () => {
    const rules = rulesOf(matrixStyles);
    const ruleOf = (selector: string) =>
      rules.find((rule) => rule.selector === selector);
    const rings = [
      ['.matrix[data-loupe="true"] .square[data-ring="0"]', "center", "3"],
      ['.matrix[data-loupe="true"] .square[data-ring="1"]', "near", "2"],
      ['.matrix[data-loupe="true"] .square[data-ring="2"]', "far", "1"],
    ] as const;

    for (const [selector, factor, layer] of rings) {
      const rule = ruleOf(selector);
      expect(rule?.body).toContain(
        `transform: scale(var(--studio-factor-loupe-${factor}))`,
      );
      expect(rule?.body).toContain(`z-index: ${layer}`);
      expect(
        rule?.media.some((query) =>
          query.includes("prefers-reduced-motion: no-preference"),
        ),
      ).toBe(true);
    }
    expect(ruleOf('.matrix[data-loupe="true"] .square')?.body).toContain(
      "transition: transform var(--studio-motion-loupe) var(--studio-ease-loupe)",
    );
    expect(ruleOf(".squares")?.body).toContain("isolation: isolate");
  });
});
