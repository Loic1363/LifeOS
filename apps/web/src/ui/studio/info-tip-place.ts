export interface Box {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

export type InfoTipSide = "below" | "above";

export interface InfoTipPlace {
  readonly side: InfoTipSide;
  readonly shift: number;
  readonly room: number | null;
}

export const AT_REST: InfoTipPlace = { side: "below", shift: 0, room: null };

export function boundsOf(panel: Box | null, window: Box, margin: number): Box {
  const inner = panel ?? window;
  return {
    left: Math.max(inner.left, window.left) + margin,
    top: Math.max(inner.top, window.top) + margin,
    right: Math.min(inner.right, window.right) - margin,
    bottom: Math.min(inner.bottom, window.bottom) - margin,
  };
}

export function infoTipPlaceOf(
  anchor: Box,
  size: { readonly width: number; readonly height: number },
  bounds: Box,
  gap: number,
): InfoTipPlace {
  const roomBelow = bounds.bottom - (anchor.bottom + gap);
  const roomAbove = anchor.top - gap - bounds.top;
  const side: InfoTipSide =
    size.height <= roomBelow || roomBelow >= roomAbove ? "below" : "above";
  const room = bounds.right - bounds.left;
  const width = Math.min(size.width, room);
  const left = Math.max(
    bounds.left,
    Math.min(anchor.left, bounds.right - width),
  );
  return {
    side,
    shift: Math.round(left - anchor.left),
    room: size.width > room ? Math.floor(room) : null,
  };
}
