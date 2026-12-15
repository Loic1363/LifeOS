import {
  type MapTileAddress,
  tilesAcross,
} from "../../domain/road/map-tile.js";

function tilesBelow(zoom: number): number {
  return (4 ** zoom - 1) / 3;
}

export function tileIdOf({ z, x, y }: MapTileAddress): number {
  let column = x;
  let row = y;
  let distance = 0;
  for (let side = tilesAcross(z) / 2; side >= 1; side /= 2) {
    const right = Math.floor(column / side) % 2 === 1;
    const lower = Math.floor(row / side) % 2 === 1;
    distance += side * side * (right ? (lower ? 2 : 3) : lower ? 1 : 0);
    column %= side;
    row %= side;
    if (!lower) {
      if (right) {
        column = side - 1 - column;
        row = side - 1 - row;
      }
      [column, row] = [row, column];
    }
  }
  return tilesBelow(z) + distance;
}
