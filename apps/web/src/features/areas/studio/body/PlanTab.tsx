import type { ReactElement } from "react";
import {
  BoardRow,
  ComparedBars,
  EmptySurface,
  InfoTip,
  KeyFigure,
  KeyFigures,
  LinkButton,
  ProgressRing,
  StudioBlock,
  StudioBoard,
  TimelineRows,
  ZeroBars,
  useWording,
} from "../../../../ui";
import { bodyStatus } from "../../body-view";
import type { BodyTabData } from "./body-tabs";
import {
  journeyRingOf,
  paceOf,
  planFiguresOf,
  planTimelineOf,
  weeklyBarsOf,
} from "./plan-tab-view";

export interface PlanTabProps {
  data: BodyTabData;
  onEditGoals: () => void;
}

function NoPlan({ onEditGoals }: { onEditGoals: () => void }): ReactElement {
  const words = useWording().messages.studioBodyTabs;
  return (
    <StudioBoard>
      <BoardRow layout="whole">
        <StudioBlock
          title={words.noPlan}
          action={
            <LinkButton onClick={onEditGoals}>{words.setGoals}</LinkButton>
          }
        >
          <EmptySurface message={words.noPlanText} size="sm" />
        </StudioBlock>
      </BoardRow>
    </StudioBoard>
  );
}

export function PlanTab({ data, onEditGoals }: PlanTabProps): ReactElement {
  const wording = useWording();
  const words = wording.messages.studioBodyTabs.plan;
  if (bodyStatus(data.plan).needsGoals) {
    return <NoPlan onEditGoals={onEditGoals} />;
  }
  const ring = journeyRingOf(data, wording);
  const pace = paceOf(data, wording);
  const weekly = weeklyBarsOf(data, wording);
  return (
    <StudioBoard fills>
      <BoardRow layout="thirds">
        <StudioBlock
          title={words.journey}
          action={
            <InfoTip label={words.journeyInfo}>{words.journeyText}</InfoTip>
          }
        >
          <ProgressRing
            fraction={ring.fraction}
            value={ring.value}
            detail={ring.detail}
            reading={ring.reading}
          />
        </StudioBlock>
        <ComparedBars
          title={words.pace}
          summary={pace.summary}
          bars={pace.bars}
          line={pace.line}
          info={{ label: words.paceInfo, text: words.paceText }}
        />
        <KeyFigures rising>
          {planFiguresOf(data, wording).map((figure) => (
            <KeyFigure key={figure.label} {...figure} />
          ))}
        </KeyFigures>
      </BoardRow>
      <BoardRow layout="wide-first">
        <ZeroBars
          title={words.weekly}
          titleOf={words.weeklyShown}
          summary={weekly.summary}
          bars={weekly.bars}
          replayKey={data.today}
          emptyMessage={words.noWeekly}
          empty={weekly.empty}
          info={{ label: words.weeklyInfo, text: words.weeklyText }}
          fills
        />
        <TimelineRows
          title={words.timeline}
          rows={planTimelineOf(data, wording)}
        />
      </BoardRow>
    </StudioBoard>
  );
}
