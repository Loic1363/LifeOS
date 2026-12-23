import { useEffect, useState } from "react";

export type RowPresence = "kept" | "entering" | "leaving";

export interface PresentRow<Row> {
  readonly key: string;
  readonly row: Row;
  readonly presence: RowPresence;
}

export interface RowPresenceOptions<Row> {
  readonly keyOf: (row: Row) => string;
  readonly still: boolean;
  readonly leaveMs: number;
}

function keptRows<Row>(
  rows: readonly Row[],
  keyOf: (row: Row) => string,
): PresentRow<Row>[] {
  return rows.map((row) => ({ key: keyOf(row), row, presence: "kept" }));
}

export function mergedRows<Row>(
  before: readonly PresentRow<Row>[],
  rows: readonly Row[],
  keyOf: (row: Row) => string,
): PresentRow<Row>[] {
  const earlier = new Map(before.map((present) => [present.key, present]));
  const next = rows.map((row): PresentRow<Row> => {
    const key = keyOf(row);
    const was = earlier.get(key);
    const presence =
      was === undefined || was.presence === "leaving"
        ? "entering"
        : was.presence;
    return { key, row, presence };
  });
  const nextKeys = new Set(next.map(({ key }) => key));
  const merged = [...next];
  let anchor = -1;
  for (const present of before) {
    if (nextKeys.has(present.key)) {
      anchor = merged.findIndex(({ key }) => key === present.key);
    } else {
      anchor += 1;
      merged.splice(anchor, 0, { ...present, presence: "leaving" });
    }
  }
  return merged;
}

export function withoutLeaving<Row>(
  rows: readonly PresentRow<Row>[],
): PresentRow<Row>[] {
  return rows.filter(({ presence }) => presence !== "leaving");
}

function keysOf<Row>(
  rows: readonly Row[],
  keyOf: (row: Row) => string,
): string {
  return JSON.stringify(rows.map(keyOf));
}

export function growsOrShrinks(
  before: readonly string[],
  after: readonly string[],
): boolean {
  const small = before.length <= after.length ? before : after;
  const large = new Set(small === before ? after : before);
  return small.every((key) => large.has(key));
}

interface PresenceState<Row> {
  readonly keys: string;
  readonly present: readonly PresentRow<Row>[];
}

function refreshed<Row>(
  present: readonly PresentRow<Row>[],
  rows: readonly Row[],
  keyOf: (row: Row) => string,
): readonly PresentRow<Row>[] {
  const latest = new Map(rows.map((row) => [keyOf(row), row]));
  return present.map((each) => {
    const row = latest.get(each.key);
    return row === undefined || each.presence === "leaving"
      ? each
      : { ...each, row };
  });
}

export function useRowPresence<Row>(
  rows: readonly Row[],
  { keyOf, still, leaveMs }: RowPresenceOptions<Row>,
): readonly PresentRow<Row>[] {
  const keys = keysOf(rows, keyOf);
  const [state, setState] = useState<PresenceState<Row>>(() => ({
    keys,
    present: keptRows(rows, keyOf),
  }));
  let current = state;
  if (state.keys !== keys) {
    const before = withoutLeaving(state.present).map(({ key }) => key);
    const moving = !still && growsOrShrinks(before, rows.map(keyOf));
    current = {
      keys,
      present: moving
        ? mergedRows(state.present, rows, keyOf)
        : keptRows(rows, keyOf),
    };
    setState(current);
  }
  const leaving = current.present.some(
    ({ presence }) => presence === "leaving",
  );

  useEffect(() => {
    if (!leaving) {
      return undefined;
    }
    const timer = window.setTimeout(() => {
      setState((before) =>
        before.keys === keys
          ? { keys, present: withoutLeaving(before.present) }
          : before,
      );
    }, leaveMs);
    return () => {
      window.clearTimeout(timer);
    };
  }, [keys, leaving, leaveMs]);

  return refreshed(
    still ? withoutLeaving(current.present) : current.present,
    rows,
    keyOf,
  );
}
