import type { CSSProperties, ReactElement } from "react";
import {
  MOTION_ATTRIBUTE,
  ORDER_ATTRIBUTE,
  StudioScope,
  useElementWidth,
  useNarrowViewport,
  useTheme,
  useTodayEntrance,
  useWording,
} from "../../../ui";
import type { TodayFrameProps } from "../today-frame";
import { TodayHero } from "../TodayHero";
import { FigureStrip } from "./FigureStrip";
import { StudioDayList } from "./StudioDayList";
import { StudioGreeting } from "./StudioGreeting";
import { StudioRoad } from "./StudioRoad";
import { studioDayList } from "./studio-day-list";
import styles from "./studio-today.module.css";
import { stripColumnsOf, studioTodaySpanAt } from "./studio-today-layout";
import { StudioTodaySpanContext } from "./studio-today-span";
import { useEntranceWindow, useTopOnPage } from "./use-today-clock";

type Section = "greeting" | "score" | "road" | "list" | "strip";

const ENTRANCE_ORDER: Readonly<Record<Section, number>> = {
  greeting: 0,
  score: 1,
  road: 2,
  list: 3,
  strip: 4,
};

function rising(section: Section): Record<string, string | number> {
  return {
    [MOTION_ATTRIBUTE]: "rise",
    [ORDER_ATTRIBUTE]: ENTRANCE_ORDER[section],
  };
}

export function StudioTodayFrame({
  hero,
  week,
  day,
}: TodayFrameProps): ReactElement {
  const wording = useWording();
  const [frame, width] = useElementWidth();
  const top = useTopOnPage(frame);
  const { sizesPx } = useTheme().scale;
  const onPhone = useNarrowViewport();
  const span = studioTodaySpanAt(width, sizesPx);
  const plays = useEntranceWindow(hero.entrance);
  useTodayEntrance(frame, plays);
  const shownDay = week.through;
  const view =
    day.list === null || day.day === undefined
      ? null
      : studioDayList(day.list, day.day.date, hero.today, wording);
  return (
    <StudioScope look="today">
      <div
        ref={frame}
        className={styles["frame"]}
        data-style="studio-today"
        data-span={span}
        style={{ "--today-top": `${String(top)}px` } as CSSProperties}
      >
        <div className={styles["half"]} data-side="start">
          <div className={styles["greetingPart"]} {...rising("greeting")}>
            <StudioGreeting
              shownDay={shownDay}
              today={hero.today}
              groups={view?.groups ?? []}
              score={hero.score}
              stretch={hero.stretch}
              now={hero.now}
            />
          </div>
          <div className={styles["scorePart"]} {...rising("score")}>
            <StudioTodaySpanContext.Provider value={span}>
              <TodayHero {...hero} />
            </StudioTodaySpanContext.Provider>
          </div>
        </div>
        <div className={styles["half"]} data-side="end">
          <div className={styles["roadPart"]} {...rising("road")}>
            <StudioRoad date={shownDay} today={hero.today} plays={plays} />
          </div>
          <div className={styles["listPart"]} {...rising("list")}>
            <StudioDayList
              view={view}
              today={day.today}
              agenda={day.agenda}
              onOpenSection={day.onOpenSection}
              onOpenArea={day.onOpenArea}
              onOpenPlans={day.onOpenPlans}
              onStartRoutine={day.onStartRoutine}
              onPlanRoutine={day.onPlanRoutine}
            />
          </div>
        </div>
        <div className={styles["stripPart"]} {...rising("strip")}>
          <FigureStrip
            kpis={hero.kpis}
            stretch={hero.stretch}
            isoWeek={week.isoWeek}
            shownDay={shownDay}
            today={hero.today}
            columns={(cells) => stripColumnsOf(span, onPhone, cells)}
            plays={plays}
            now={hero.now}
            onOpenArea={hero.onOpenArea}
          />
        </div>
      </div>
    </StudioScope>
  );
}
