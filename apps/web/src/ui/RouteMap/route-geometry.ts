export interface RoutePoint {
  readonly latitude: number;
  readonly longitude: number;
}

export type RouteLine = readonly RoutePoint[];

export interface ScreenPoint {
  readonly x: number;
  readonly y: number;
}

export type MapProjection = (point: RoutePoint) => ScreenPoint;

export type LongitudeLatitude = [longitude: number, latitude: number];

export interface RouteBounds {
  readonly west: number;
  readonly south: number;
  readonly east: number;
  readonly north: number;
}

export function longitudeLatitude({
  latitude,
  longitude,
}: RoutePoint): LongitudeLatitude {
  return [longitude, latitude];
}

export function boundsOf(points: readonly RoutePoint[]): RouteBounds | null {
  const [first, ...others] = points;
  if (first === undefined) {
    return null;
  }
  return others.reduce<RouteBounds>(
    (bounds, { latitude, longitude }) => ({
      west: Math.min(bounds.west, longitude),
      south: Math.min(bounds.south, latitude),
      east: Math.max(bounds.east, longitude),
      north: Math.max(bounds.north, latitude),
    }),
    {
      west: first.longitude,
      south: first.latitude,
      east: first.longitude,
      north: first.latitude,
    },
  );
}
