const UINT32_RANGE = 4_294_967_296;
const MULBERRY_INCREMENT = 0x6d2b79f5;

export interface SeededRandom {
  next(): number;
  chance(probability: number): boolean;
  integer(minimum: number, maximum: number): number;
  between(minimum: number, maximum: number): number;
  pick<T>(choices: readonly T[]): T;
}

export function createSeededRandom(seed: number): SeededRandom {
  let state = seed >>> 0;

  const next = (): number => {
    state = (state + MULBERRY_INCREMENT) >>> 0;
    let mixed = state;
    mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / UINT32_RANGE;
  };

  const integer = (minimum: number, maximum: number): number =>
    minimum + Math.floor(next() * (maximum - minimum + 1));

  return {
    next,
    chance: (probability) => next() < probability,
    integer,
    between: (minimum, maximum) => minimum + next() * (maximum - minimum),
    pick<T>(choices: readonly T[]): T {
      const choice = choices[integer(0, choices.length - 1)];
      if (choice === undefined) {
        throw new Error("pick needs at least one choice");
      }
      return choice;
    },
  };
}
