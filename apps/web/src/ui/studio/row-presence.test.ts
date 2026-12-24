import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  growsOrShrinks,
  mergedRows,
  useRowPresence,
  type PresentRow,
} from "./row-presence";

const LEAVE_MS = 320;

const keyOf = (row: string): string => row;

const kept = (rows: readonly string[]): PresentRow<string>[] =>
  rows.map((row) => ({ key: row, row, presence: "kept" }));

const presenceOf = (rows: readonly PresentRow<string>[]): readonly string[] =>
  rows.map(({ key, presence }) => `${key} ${presence}`);

function rendered(first: readonly string[], still = false) {
  return renderHook(
    ({ rows }: { rows: readonly string[] }) =>
      useRowPresence(rows, { keyOf, still, leaveMs: LEAVE_MS }),
    { initialProps: { rows: first } },
  );
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("the rows of a list that grows or shrinks", () => {
  it("keeps the rows that stay, and puts the new ones in their place as entering", () => {
    expect(
      presenceOf(mergedRows(kept(["a", "b"]), ["a", "b", "c", "d"], keyOf)),
    ).toEqual(["a kept", "b kept", "c entering", "d entering"]);
  });

  it("keeps the rows that go in their former place as leaving", () => {
    expect(
      presenceOf(
        mergedRows(kept(["x", "a", "y", "b", "z"]), ["a", "b"], keyOf),
      ),
    ).toEqual(["x leaving", "a kept", "y leaving", "b kept", "z leaving"]);
  });

  it("brings a leaving row back as entering", () => {
    const leaving = mergedRows(kept(["a", "b"]), ["a"], keyOf);

    expect(presenceOf(mergedRows(leaving, ["a", "b"], keyOf))).toEqual([
      "a kept",
      "b entering",
    ]);
  });

  it("tells a list that grows or shrinks from one that changes its rows", () => {
    expect(growsOrShrinks(["a"], ["a", "b"])).toBe(true);
    expect(growsOrShrinks(["a", "b"], ["b"])).toBe(true);
    expect(growsOrShrinks(["a", "b"], ["b", "c"])).toBe(false);
  });
});

describe("useRowPresence", () => {
  it("shows the first rows as they are, without any movement", () => {
    const { result } = rendered(["a", "b"]);

    expect(presenceOf(result.current)).toEqual(["a kept", "b kept"]);
  });

  it("lets new rows enter, and keeps them entering through later renders", () => {
    const { result, rerender } = rendered(["a"]);

    rerender({ rows: ["a", "b"] });
    rerender({ rows: ["a", "b"] });

    expect(presenceOf(result.current)).toEqual(["a kept", "b entering"]);
  });

  it("keeps leaving rows for the time of their animation, then drops them", () => {
    const { result, rerender } = rendered(["a", "b", "c"]);

    rerender({ rows: ["a"] });
    expect(presenceOf(result.current)).toEqual([
      "a kept",
      "b leaving",
      "c leaving",
    ]);

    act(() => {
      vi.advanceTimersByTime(LEAVE_MS - 1);
    });
    expect(result.current).toHaveLength(3);

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(presenceOf(result.current)).toEqual(["a kept"]);
  });

  it("changes the list at once with reduced motion", () => {
    const { result, rerender } = rendered(["a", "b"], true);

    rerender({ rows: ["a"] });
    expect(presenceOf(result.current)).toEqual(["a kept"]);

    rerender({ rows: ["a", "b"] });
    expect(presenceOf(result.current)).toEqual(["a kept", "b kept"]);
  });

  it("changes the list at once when other rows replace it", () => {
    const { result, rerender } = rendered(["a", "b"]);

    rerender({ rows: ["c", "d"] });

    expect(presenceOf(result.current)).toEqual(["c kept", "d kept"]);
  });

  it("gives the rows that stay their latest data", () => {
    const { result, rerender } = renderHook(
      ({ rows }: { rows: readonly { id: string; text: string }[] }) =>
        useRowPresence(rows, {
          keyOf: ({ id }) => id,
          still: false,
          leaveMs: LEAVE_MS,
        }),
      { initialProps: { rows: [{ id: "a", text: "before" }] } },
    );

    rerender({ rows: [{ id: "a", text: "after" }] });

    expect(result.current.map(({ row }) => row.text)).toEqual(["after"]);
  });
});
