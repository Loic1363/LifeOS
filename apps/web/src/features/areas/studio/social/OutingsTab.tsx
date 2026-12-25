import type { SocialResponse } from "@lifeos/contracts";
import { useMemo, type ReactElement } from "react";
import { studioTabsSizesPx } from "../../../../style";
import {
  BoardRow,
  CounterFigure,
  DayMatrix,
  KeyFigure,
  KeyFigures,
  OutingList,
  RoundedBars,
  SquareBar,
  StudioBoard,
  useWording,
} from "../../../../ui";
import {
  LEAST_WEEKS_SHOWN,
  MOST_AVATARS_OF_AN_OUTING,
  latestOutingsOf,
  outingWeekBarsOf,
  outingsFiguresOf,
  outingsMatrixOf,
} from "./outings-view";
import { SocialFigures } from "./SocialFigures";

export function OutingsTab({
  social,
}: {
  social: SocialResponse;
}): ReactElement {
  const wording = useWording();
  const words = wording.messages.studioSocialTabs;
  const { outings, weeklyGoal } = social;
  const matrix = useMemo(
    () => outingsMatrixOf(social, wording),
    [social, wording],
  );
  const weeks = outingWeekBarsOf(social, wording);
  return (
    <StudioBoard>
      <BoardRow layout="thirds">
        <CounterFigure
          title={words.outings.thisWeek}
          slots={[
            {
              value: String(outings.thisWeek),
              unit: words.outings.ofGoal(weeklyGoal),
            },
          ]}
          info={{
            label: words.outings.runInfo,
            text: words.outings.runText,
          }}
          line={words.outings.run(outings.weeksAtGoalInARow)}
        >
          <SquareBar
            value={Math.min(outings.thisWeek, weeklyGoal)}
            step={1}
            squares={weeklyGoal}
            mark="social-four"
            reading={words.outings.segments(outings.thisWeek, weeklyGoal)}
            size="large"
          />
        </CounterFigure>
        <DayMatrix
          {...matrix}
          inTabs
          numbered
          revealed={{
            figures: [],
            spoken: [],
            infoLabel: words.outings.matrixInfo,
          }}
          emptyMessage={words.outings.noLatest}
        />
        <SocialFigures>
          <KeyFigures>
            {outingsFiguresOf(outings, wording).map((figure) => (
              <KeyFigure key={figure.label} {...figure} />
            ))}
          </KeyFigures>
        </SocialFigures>
      </BoardRow>
      <BoardRow layout="wide-first">
        <RoundedBars
          title={words.outings.perWeekTitle}
          summary={weeks.summary}
          bars={weeks.bars}
          scaleTop={weeks.scaleTop}
          goal={{ value: weeklyGoal, label: String(weeklyGoal) }}
          replayKey={social.date}
          emptyMessage={words.outings.noLatest}
          info={{
            label: words.outings.perWeekInfo,
            text: words.outings.perWeekText(weeklyGoal),
          }}
          fitLeast={LEAST_WEEKS_SHOWN}
          emptyAsStub
          plotHeight={studioTabsSizesPx.socialBarsPlot}
        />
        <OutingList
          title={words.outings.latest}
          outings={latestOutingsOf(social, wording)}
          emptyMessage={words.outings.noLatest}
          mostAvatars={MOST_AVATARS_OF_AN_OUTING}
          othersLabel={words.person.others}
        />
      </BoardRow>
    </StudioBoard>
  );
}
