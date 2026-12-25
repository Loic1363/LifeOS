export interface BubbleValue {
  readonly key: string;
  readonly value: number;
}

export interface PlacedBubble {
  readonly key: string;
  readonly x: number;
  readonly y: number;
  readonly radius: number;
}

export interface BubbleBox {
  readonly width: number;
  readonly height: number;
  readonly gap: number;
  readonly largestShare: number;
}

interface RawBubble {
  readonly key: string;
  readonly x: number;
  readonly y: number;
  readonly radius: number;
}

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
const SPIRAL_STEP = 0.05;
const MOST_TRIES = 40_000;
const RAW_GAP = 0.08;

function radiusOf(value: number): number {
  return Math.sqrt(Math.max(0, value) / Math.PI);
}

function overlaps(
  x: number,
  y: number,
  radius: number,
  placed: readonly RawBubble[],
  gap: number,
): boolean {
  return placed.some(
    (other) =>
      Math.hypot(other.x - x, other.y - y) < other.radius + radius + gap,
  );
}

function placeRaw(
  values: readonly BubbleValue[],
  aspect: number,
): readonly RawBubble[] {
  const placed: RawBubble[] = [];
  const unit = Math.max(...values.map(({ value }) => radiusOf(value)));
  const gap = RAW_GAP * unit;
  for (const { key, value } of values) {
    const radius = radiusOf(value);
    for (let attempt = 0; attempt <= MOST_TRIES; attempt += 1) {
      const angle = attempt * GOLDEN_ANGLE;
      const distance = SPIRAL_STEP * unit * Math.sqrt(attempt) * 4;
      const x = Math.cos(angle) * distance * aspect;
      const y = Math.sin(angle) * distance;
      if (!overlaps(x, y, radius, placed, gap) || attempt === MOST_TRIES) {
        placed.push({ key, x, y, radius });
        break;
      }
    }
  }
  return placed;
}

export function bubbleLayout(
  values: readonly BubbleValue[],
  box: BubbleBox,
): readonly PlacedBubble[] {
  const shown = values.filter(({ value }) => value > 0);
  if (shown.length === 0 || box.width <= 0 || box.height <= 0) {
    return [];
  }
  const aspect = Math.max(1, box.width / box.height);
  const raw = placeRaw(shown, aspect);
  const left = Math.min(...raw.map(({ x, radius }) => x - radius));
  const right = Math.max(...raw.map(({ x, radius }) => x + radius));
  const top = Math.min(...raw.map(({ y, radius }) => y - radius));
  const bottom = Math.max(...raw.map(({ y, radius }) => y + radius));
  const largest = Math.max(...raw.map(({ radius }) => radius));
  const room = {
    width: Math.max(0, box.width - 2 * box.gap),
    height: Math.max(0, box.height - 2 * box.gap),
  };
  const scale = Math.min(
    room.width / (right - left),
    room.height / (bottom - top),
    (box.largestShare * Math.min(box.width, box.height)) / (2 * largest),
  );
  const middleX = (left + right) / 2;
  const middleY = (top + bottom) / 2;
  return raw.map(({ key, x, y, radius }) => ({
    key,
    x: box.width / 2 + (x - middleX) * scale,
    y: box.height / 2 + (y - middleY) * scale,
    radius: radius * scale,
  }));
}
