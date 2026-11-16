const HEX_COLOR = /^#[0-9a-f]{6}$/i;
const CHANNEL_SHIFTS = [16, 8, 0] as const;
const CHANNEL_MASK = 255;

function channelsOf(hexColor: string): readonly number[] {
  if (!HEX_COLOR.test(hexColor)) {
    throw new Error(`Expected a six-digit hex color, received "${hexColor}"`);
  }
  const value = Number.parseInt(hexColor.slice(1), 16);
  return CHANNEL_SHIFTS.map((shift) => (value >> shift) & CHANNEL_MASK);
}

export function mixColors(
  firstHex: string,
  secondHex: string,
  firstShare: number,
): string {
  if (firstShare < 0 || firstShare > 1) {
    throw new Error(
      `Expected a share from 0 to 1, received ${String(firstShare)}`,
    );
  }
  const second = channelsOf(secondHex);
  const mixed = channelsOf(firstHex).map((channel, index) =>
    Math.round(channel * firstShare + (second[index] ?? 0) * (1 - firstShare)),
  );
  return `#${mixed.map((channel) => channel.toString(16).padStart(2, "0")).join("")}`;
}
