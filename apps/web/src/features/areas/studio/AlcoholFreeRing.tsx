import type { AlcoholFreeStretchResponse } from "@lifeos/contracts";
import type { ReactElement } from "react";
import { stretchParts } from "../../../data";
import type { Wording } from "../../../style";
import { ProgressRing, RingBeside, StudioNote, useWording } from "../../../ui";
import { alcoholFreeView } from "../../today/alcohol-free";
import { useTickingClock } from "../../today/use-ticking-clock";

export interface AlcoholFreeRingProps {
  stretch: AlcoholFreeStretchResponse | undefined;
  now: () => Date;
}

interface RingView {
  readonly fraction: number | null;
  readonly value: string;
  readonly detail: string;
  readonly reading: string;
  readonly note: string;
}

const NO_VALUE = "–";

export function alcoholFreeRingView(
  stretch: AlcoholFreeStretchResponse | undefined,
  now: Date,
  wording: Wording,
): RingView {
  const { formats, messages } = wording;
  const words = messages.studioDrinks.ring;
  const view = alcoholFreeView(stretch, now, wording);
  if (stretch?.state !== "counting" || view.state !== "counting") {
    const note = view.state === "no_data" ? words.noDrink : "";
    return {
      fraction: null,
      value: NO_VALUE,
      detail: "",
      reading: note === "" ? words.title : note,
      note,
    };
  }
  const { start, end } = stretch.longestStretch;
  const elapsed =
    now.getTime() - new Date(stretch.currentStretchStart).getTime();
  const longest =
    end === null
      ? elapsed
      : new Date(end).getTime() - new Date(start).getTime();
  const [first, ...rest] = formats.stretchSlots(
    stretchParts(new Date(stretch.currentStretchStart), now),
  );
  const beaten = end === null || elapsed >= longest;
  return {
    fraction: beaten ? 1 : elapsed / longest,
    value: first === undefined ? NO_VALUE : `${first.value} ${first.unit}`,
    detail: rest.map(({ value, unit }) => `${value} ${unit}`).join(" "),
    reading: messages.common.labelled(words.title, view.reading),
    note: beaten
      ? words.longestYet(view.longest.dates)
      : words.toMatch(
          formats.formatLongestStretch(
            stretchParts(now, new Date(now.getTime() + longest - elapsed)),
          ),
          view.longest.duration,
          view.longest.dates,
        ),
  };
}

export function AlcoholFreeRing({
  stretch,
  now,
}: AlcoholFreeRingProps): ReactElement {
  const wording = useWording();
  const view = alcoholFreeRingView(stretch, useTickingClock(now), wording);
  return (
    <RingBeside
      title={wording.messages.studioDrinks.ring.title}
      ring={
        <ProgressRing
          fraction={view.fraction}
          value={view.value}
          detail={view.detail}
          reading={view.reading}
        />
      }
    >
      <StudioNote>{view.note}</StudioNote>
    </RingBeside>
  );
}
