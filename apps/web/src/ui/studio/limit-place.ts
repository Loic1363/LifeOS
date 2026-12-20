const ROOM_FOR_A_LABEL = 0.22;

export type LimitSide = "start" | "end";

export function isCrossedByLimit(
  value: number,
  limit: number | undefined,
  highest: number,
): boolean {
  return (
    limit !== undefined &&
    value < limit &&
    limit - value < ROOM_FOR_A_LABEL * highest
  );
}

function hasRoomForLimit(
  value: number | undefined,
  limit: number,
  highest: number,
): boolean {
  return (
    value !== undefined && Math.abs(value - limit) >= ROOM_FOR_A_LABEL * highest
  );
}

export function limitSideOf(
  values: readonly number[],
  limit: number,
  highest: number,
): LimitSide {
  return !hasRoomForLimit(values[0], limit, highest) &&
    hasRoomForLimit(values.at(-1), limit, highest)
    ? "end"
    : "start";
}
