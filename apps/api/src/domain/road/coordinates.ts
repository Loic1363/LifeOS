export interface Coordinates {
  readonly latitude: number;
  readonly longitude: number;
}

export const COORDINATE_DECIMALS = 5;
export const EARTH_RADIUS_METERS = 6_371_008.8;

const DEGREES_TO_RADIANS = Math.PI / 180;
const COORDINATE_SCALE = 10 ** COORDINATE_DECIMALS;
const LATITUDE_LIMIT = 90;
const LONGITUDE_LIMIT = 180;

export function isCoordinates(latitude: number, longitude: number): boolean {
  return (
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    Math.abs(latitude) <= LATITUDE_LIMIT &&
    Math.abs(longitude) <= LONGITUDE_LIMIT
  );
}

export function roundedCoordinate(value: number): number {
  return Math.round(value * COORDINATE_SCALE) / COORDINATE_SCALE;
}

export function roundedCoordinates(point: Coordinates): Coordinates {
  return {
    latitude: roundedCoordinate(point.latitude),
    longitude: roundedCoordinate(point.longitude),
  };
}

export function sameCoordinates(
  left: Coordinates,
  right: Coordinates,
): boolean {
  return left.latitude === right.latitude && left.longitude === right.longitude;
}

export function distanceMeters(from: Coordinates, to: Coordinates): number {
  const fromLatitude = from.latitude * DEGREES_TO_RADIANS;
  const toLatitude = to.latitude * DEGREES_TO_RADIANS;
  const latitudeChange = toLatitude - fromLatitude;
  const longitudeChange = (to.longitude - from.longitude) * DEGREES_TO_RADIANS;
  const chord =
    Math.sin(latitudeChange / 2) ** 2 +
    Math.cos(fromLatitude) *
      Math.cos(toLatitude) *
      Math.sin(longitudeChange / 2) ** 2;
  return 2 * EARTH_RADIUS_METERS * Math.asin(Math.min(1, Math.sqrt(chord)));
}

export interface PlanePoint {
  readonly x: number;
  readonly y: number;
}

export function planeProjection(
  referenceLatitude: number,
): (point: Coordinates) => PlanePoint {
  const metersPerDegree = EARTH_RADIUS_METERS * DEGREES_TO_RADIANS;
  const longitudeScale =
    metersPerDegree * Math.cos(referenceLatitude * DEGREES_TO_RADIANS);
  return (point) => ({
    x: point.longitude * longitudeScale,
    y: point.latitude * metersPerDegree,
  });
}
