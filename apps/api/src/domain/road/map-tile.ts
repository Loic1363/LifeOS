export interface MapTileAddress {
  readonly z: number;
  readonly x: number;
  readonly y: number;
}

export interface MapZoomRange {
  readonly minZoom: number;
  readonly maxZoom: number;
}

export function tilesAcross(zoom: number): number {
  return 2 ** zoom;
}

export function zoomIsWithin(zoom: number, range: MapZoomRange): boolean {
  return zoom >= range.minZoom && zoom <= range.maxZoom;
}

export function isOnTheGrid(position: number, zoom: number): boolean {
  return (
    Number.isInteger(position) && position >= 0 && position < tilesAcross(zoom)
  );
}
