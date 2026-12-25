import type { SocialResponse } from "@lifeos/contracts";
import type { ReactElement } from "react";
import { studioTabsSizesPx } from "../../../../style";
import {
  BoardRow,
  CounterFigure,
  KeyFigure,
  KeyFigures,
  PointsMeter,
  RoundedBars,
  StudioBoard,
  useWording,
} from "../../../../ui";
import {
  LEAST_SCORE_WEEKS,
  scoreChangeOf,
  scoreFiguresOf,
  scoreWeekBarsOf,
} from "./score-view";
import { SocialFigures } from "./SocialFigures";

export function ScoreTab({ social }: { social: SocialResponse }): ReactElement {
  const wording = useWording();
  const words = wording.messages.studioSocialTabs.score;
  const { score } = social;
  const bars = scoreWeekBarsOf(score, wording);
  return (
    <StudioBoard>
      <BoardRow layout="thirds">
        <CounterFigure
          title={words.pillarTitle}
          slots={[
            {
              value: String(score.points),
              unit: words.ofMaximum(score.maximum),
            },
          ]}
          line={scoreChangeOf(score, wording)}
        >
          <PointsMeter
            share={score.points / score.maximum}
            reading={words.meter(score.points, score.maximum)}
          />
        </CounterFigure>
        <RoundedBars
          title={words.perWeekTitle}
          summary={words.perWeekSummary(bars.length)}
          bars={bars}
          scaleTop={score.maximum}
          replayKey={social.date}
          emptyMessage={words.noWeeks}
          info={{ label: words.perWeekInfo, text: words.perWeekText }}
          fitLeast={LEAST_SCORE_WEEKS}
          slotRoom={studioTabsSizesPx.pointsBarRoom}
          emptyAsStub
        />
        <SocialFigures>
          <KeyFigures>
            {scoreFiguresOf(social, wording).map((figure) => (
              <KeyFigure key={figure.label} {...figure} />
            ))}
          </KeyFigures>
        </SocialFigures>
      </BoardRow>
    </StudioBoard>
  );
}
