export function segmentFills(
  value: number,
  maximum: number,
  segments: number,
): readonly number[] {
  if (segments <= 0 || maximum <= 0) {
    return [];
  }
  const perSegment = maximum / segments;
  const reached = Math.min(maximum, Math.max(0, value));
  return Array.from({ length: segments }, (_, index) =>
    Math.min(1, Math.max(0, (reached - index * perSegment) / perSegment)),
  );
}
