import type { AlcoholFreeStretchResponse } from "@lifeos/contracts";
import { brusselsWallTime, stretchParts } from "../../../../data";
import type { Wording } from "../../../../style";
import {
  squaresFor,
  squareStepOf,
  type CounterSlot,
  type FigureChip,
  type SquareBarBox,
} from "../../../../ui";
import { alcoholFreeView } from "../../../today/alcohol-free";
import { NO_VALUE } from "./month-figures";

export interface CounterBar {
  readonly days: number;
  readonly step: number;
  readonly squares: number;
  readonly reading: string;
  readonly box: SquareBarBox;
}

export interface CounterView {
  readonly slots: readonly CounterSlot[];
  readonly small: CounterSlot | undefined;
  readonly reading: string | undefined;
  readonly bar: CounterBar | null;
  readonly chips: readonly FigureChip[];
  readonly line: string | undefined;
}

const MILLISECONDS_PER_DAY = 86_400_000;
const DAYS_PER_SQUARE = [1, 2, 3, 7, 14, 30, 90] as const;
const MOST_SQUARES = 21;
const LARGE_SLOTS = 2;

function matchedAt(instant: Date, { formats, messages }: Wording): string {
  const wall = brusselsWallTime(instant);
  const local = new Date(
    wall.year,
    wall.month - 1,
    wall.day,
    wall.hour,
    wall.minute,
  );
  return messages.studioDrinksTabs.counter.match(
    formats.formatDayInFull(local),
    formats.formatTime(local),
  );
}

export function counterViewOf(
  stretch: AlcoholFreeStretchResponse | undefined,
  now: Date,
  wording: Wording,
): CounterView {
  const words = wording.messages.studioDrinksTabs.counter;
  const view = alcoholFreeView(stretch, now, wording);
  if (stretch?.state !== "counting" || view.state !== "counting") {
    return {
      slots: [{ value: NO_VALUE, unit: "" }],
      small: undefined,
      reading: undefined,
      bar: null,
      chips: [],
      line: view.state === "no_data" ? words.noDrink : undefined,
    };
  }
  const { start, end } = stretch.longestStretch;
  const elapsed = Math.max(
    0,
    now.getTime() - new Date(stretch.currentStretchStart).getTime(),
  );
  const longest =
    end === null
      ? elapsed
      : new Date(end).getTime() - new Date(start).getTime();
  const beaten = end === null || elapsed >= longest;
  const days = elapsed / MILLISECONDS_PER_DAY;
  const longestDays = Math.max(elapsed, longest) / MILLISECONDS_PER_DAY;
  const step = squareStepOf(longestDays, DAYS_PER_SQUARE, MOST_SQUARES);
  const box: SquareBarBox = {
    lead: words.longestDates(view.longest.duration, view.longest.dates),
    value: words.toMatch(Math.floor(days), Math.floor(longestDays)),
    detail: step === 1 ? undefined : words.squareOfDays(step),
  };
  const slots = wording.formats.stretchSlots(
    stretchParts(new Date(stretch.currentStretchStart), now),
  );
  const chip: FigureChip = beaten
    ? { text: words.longestYet, tone: "green" }
    : view.origin !== null
      ? { text: words.freshStart, tone: "neutral" }
      : { text: words.longest(view.longest.duration), tone: "neutral" };
  return {
    slots: slots.slice(0, LARGE_SLOTS),
    small: slots[LARGE_SLOTS],
    reading: view.reading,
    bar: {
      days,
      step,
      squares: Math.max(1, squaresFor(longestDays, step)),
      reading: [
        box.value,
        box.lead,
        ...(box.detail === undefined ? [] : [box.detail]),
      ].join(" · "),
      box,
    },
    chips: [chip],
    line: beaten
      ? undefined
      : matchedAt(new Date(now.getTime() + longest - elapsed), wording),
  };
}
