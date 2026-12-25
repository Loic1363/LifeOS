import type { SocialResponse } from "@lifeos/contracts";
import type { ReactElement } from "react";
import { studioTabsSizesPx } from "../../../../style";
import {
  BoardRow,
  ComparedBars,
  CounterFigure,
  EveningRanges,
  KeyFigure,
  KeyFigures,
  RoundedBars,
  StudioBoard,
  useWording,
} from "../../../../ui";
import {
  eveningFiguresOf,
  eveningRangesOf,
  homeLinesOf,
  sleepComparisonOf,
  weekdayBarsOf,
} from "./evenings-view";
import { clockOf } from "./social-clock";
import { SocialFigures } from "./SocialFigures";

export function EveningsTab({
  social,
}: {
  social: SocialResponse;
}): ReactElement {
  const wording = useWording();
  const { formats } = wording;
  const words = wording.messages.studioSocialTabs.evenings;
  const { evenings } = social;
  const ranges = eveningRangesOf(evenings, wording);
  const sleep = sleepComparisonOf(evenings, wording);
  const weekdays = weekdayBarsOf(evenings, wording);
  return (
    <StudioBoard>
      <BoardRow layout="thirds">
        <CounterFigure
          title={words.homeTitle}
          slots={[
            {
              value:
                evenings.averageHome === null
                  ? "–"
                  : clockOf(evenings.averageHome),
              unit: "",
            },
          ]}
          info={{
            label: words.homeInfo,
            text: words.homeText(evenings.withoutEnd),
          }}
          lines={homeLinesOf(evenings, wording)}
        />
        <EveningRanges
          title={words.rangesTitle}
          summary={words.rangesSummary(ranges.length)}
          ranges={ranges}
          info={{
            label: words.rangesInfo,
            text: words.rangesText(evenings.ranges.withoutEnd),
          }}
          emptyMessage={words.noRanges}
          hourLabel={formats.formatHourLabel}
        />
        <ComparedBars
          title={words.sleepTitle}
          summary={sleep.bars
            .map(
              ({ label, valueLabel, note }) =>
                `${label} ${valueLabel} · ${note}`,
            )
            .join(". ")}
          bars={sleep.bars}
          line={sleep.line}
          info={{
            label: words.sleepInfo,
            text: words.sleepText(
              evenings.sleepAfter.afterOuting.count,
              evenings.sleepAfter.otherNights.count,
            ),
          }}
          emptyMessage={sleep.enough ? undefined : words.notEnough}
        />
      </BoardRow>
      <BoardRow layout="wide-first">
        <RoundedBars
          title={words.weekdaysTitle}
          summary={weekdays.summary}
          bars={weekdays.bars}
          scaleTop={weekdays.scaleTop}
          replayKey={social.date}
          emptyMessage={wording.messages.studioSocialTabs.outings.noBusiest}
          emptyAsStub
          plotHeight={studioTabsSizesPx.socialBarsPlot}
        />
        <SocialFigures>
          <KeyFigures>
            {eveningFiguresOf(evenings, wording).map((figure) => (
              <KeyFigure key={figure.label} {...figure} />
            ))}
          </KeyFigures>
        </SocialFigures>
      </BoardRow>
    </StudioBoard>
  );
}
