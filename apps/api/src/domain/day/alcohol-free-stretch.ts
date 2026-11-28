export interface LongestStretch {
  readonly start: Date;
  readonly end: Date | null;
}

export interface NoDrinkLogged {
  readonly state: "no_data";
}

export interface CountingStretch {
  readonly state: "counting";
  readonly currentStretchStart: Date;
  readonly longestStretch: LongestStretch;
}

export type AlcoholFreeStretch = NoDrinkLogged | CountingStretch;

export const ALCOHOL_FREE_STRETCH_STATES = ["no_data", "counting"] as const;

export const NO_DRINK_LOGGED: NoDrinkLogged = { state: "no_data" };

interface EndedStretch {
  readonly start: Date;
  readonly end: Date;
}

function durationOf(stretch: EndedStretch): number {
  return stretch.end.getTime() - stretch.start.getTime();
}

function notAfter(instant: Date, now: Date): Date {
  return instant.getTime() > now.getTime() ? now : instant;
}

function inTimeOrder(instants: readonly Date[], now: Date): readonly Date[] {
  return instants
    .map((instant) => notAfter(instant, now))
    .sort((left, right) => left.getTime() - right.getTime());
}

function gapsBetween(drinks: readonly Date[]): readonly EndedStretch[] {
  return drinks.slice(1).map((end, index) => ({
    start: drinks[index] ?? end,
    end,
  }));
}

function longestOrMostRecent(
  longest: EndedStretch,
  stretch: EndedStretch,
): EndedStretch {
  return durationOf(stretch) >= durationOf(longest) ? stretch : longest;
}

function longestEndedStretch(drinks: readonly Date[]): EndedStretch | null {
  const [first, ...others] = gapsBetween(drinks);
  return first === undefined ? null : others.reduce(longestOrMostRecent, first);
}

export function alcoholFreeStretch(
  drinkInstants: readonly Date[],
  now: Date,
): AlcoholFreeStretch {
  const drinks = inTimeOrder(drinkInstants, now);
  const latest = drinks.at(-1);
  if (latest === undefined) {
    return NO_DRINK_LOGGED;
  }
  const ended = longestEndedStretch(drinks);
  const current = now.getTime() - latest.getTime();
  return {
    state: "counting",
    currentStretchStart: latest,
    longestStretch:
      ended === null || current > durationOf(ended)
        ? { start: latest, end: null }
        : ended,
  };
}

export type StretchOrigin = "last_drink" | "fresh_start";

export interface OriginStretch extends CountingStretch {
  readonly countedFrom: StretchOrigin;
}

export type AlcoholFreeStretchSince = NoDrinkLogged | OriginStretch;

export function alcoholFreeStretchSince(
  drinkInstants: readonly Date[],
  now: Date,
  freshStartAt: Date | null,
): AlcoholFreeStretchSince {
  if (freshStartAt === null) {
    const stretch = alcoholFreeStretch(drinkInstants, now);
    return stretch.state === "no_data"
      ? stretch
      : { ...stretch, countedFrom: "last_drink" };
  }
  const sinceFreshStart = drinkInstants.filter(
    (instant) => instant.getTime() >= freshStartAt.getTime(),
  );
  const stretch = alcoholFreeStretch([freshStartAt, ...sinceFreshStart], now);
  return stretch.state === "no_data"
    ? stretch
    : {
        ...stretch,
        countedFrom:
          sinceFreshStart.length === 0 ? "fresh_start" : "last_drink",
      };
}
