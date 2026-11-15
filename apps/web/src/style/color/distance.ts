const HEX_COLOR = /^#[0-9a-f]{6}$/i;
const D65_WHITE = { x: 0.95047, y: 1, z: 1.08883 } as const;
const LAB_EPSILON = 0.008856;
const LAB_KAPPA = 7.787;
const LAB_OFFSET = 16 / 116;

interface LabColor {
  readonly lightness: number;
  readonly a: number;
  readonly b: number;
}

function linearChannel(channel: number): number {
  const ratio = channel / 255;
  return ratio <= 0.04045 ? ratio / 12.92 : ((ratio + 0.055) / 1.055) ** 2.4;
}

function labPivot(ratio: number): number {
  return ratio > LAB_EPSILON
    ? Math.cbrt(ratio)
    : LAB_KAPPA * ratio + LAB_OFFSET;
}

function labOf(hexColor: string): LabColor {
  if (!HEX_COLOR.test(hexColor)) {
    throw new Error(`Expected a six-digit hex color, received "${hexColor}"`);
  }
  const value = Number.parseInt(hexColor.slice(1), 16);
  const red = linearChannel((value >> 16) & 255);
  const green = linearChannel((value >> 8) & 255);
  const blue = linearChannel(value & 255);
  const x = labPivot(
    (0.4124564 * red + 0.3575761 * green + 0.1804375 * blue) / D65_WHITE.x,
  );
  const y = labPivot(
    (0.2126729 * red + 0.7151522 * green + 0.072175 * blue) / D65_WHITE.y,
  );
  const z = labPivot(
    (0.0193339 * red + 0.119192 * green + 0.9503041 * blue) / D65_WHITE.z,
  );
  return { lightness: 116 * y - 16, a: 500 * (x - y), b: 200 * (y - z) };
}

export function colorDistance(firstHex: string, secondHex: string): number {
  const first = labOf(firstHex);
  const second = labOf(secondHex);
  return Math.hypot(
    first.lightness - second.lightness,
    first.a - second.a,
    first.b - second.b,
  );
}
