import {
  type NameCase,
  type RelativePath,
  childPath,
  isSameOrInside,
  isSamePath,
} from "./relative-path.js";

export const QUICK_ACCESS_MAX = 50;

export const QUICK_ACCESS_FULL_MESSAGE = `Quick access holds ${String(QUICK_ACCESS_MAX)} folders at most`;
export const PIN_ORDER_MESSAGE = "must name every pinned folder once";

export interface Pin {
  readonly id: number;
  readonly path: RelativePath;
}

export interface PinsMove {
  readonly moved: readonly Pin[];
  readonly dropped: readonly number[];
}

export function pinnedAt(
  pins: readonly Pin[],
  path: RelativePath,
  nameCase: NameCase,
): Pin | null {
  return pins.find((pin) => isSamePath(pin.path, path, nameCase)) ?? null;
}

export function isQuickAccessFull(pins: readonly Pin[]): boolean {
  return pins.length >= QUICK_ACCESS_MAX;
}

export function isCompleteOrder(
  pins: readonly Pin[],
  ids: readonly number[],
): boolean {
  const wanted = new Set(ids);
  return (
    ids.length === pins.length &&
    wanted.size === pins.length &&
    pins.every((pin) => wanted.has(pin.id))
  );
}

function relocated(
  path: RelativePath,
  from: RelativePath,
  to: RelativePath,
): RelativePath {
  return path.segments.slice(from.segments.length).reduce(childPath, to);
}

export function pinsAfterMove(
  pins: readonly Pin[],
  from: RelativePath,
  to: RelativePath,
  nameCase: NameCase,
): PinsMove {
  const carried = pins.filter((pin) =>
    isSameOrInside(from, pin.path, nameCase),
  );
  const staying = pins.filter((pin) => !carried.includes(pin));
  const arrivals = carried.map((pin) => ({
    id: pin.id,
    path: relocated(pin.path, from, to),
  }));
  const taken = (pin: Pin): boolean =>
    pinnedAt(staying, pin.path, nameCase) !== null;
  return {
    moved: arrivals.filter((pin) => !taken(pin)),
    dropped: arrivals.filter(taken).map((pin) => pin.id),
  };
}
