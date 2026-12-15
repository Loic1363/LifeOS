import type { ReactElement } from "react";
import { useElementWidth, useTheme } from "../../../ui";
import type { TodayFrameProps } from "../today-frame";
import { TodayHero } from "../TodayHero";
import { atlasFrameSpanAt } from "./atlas-frame";
import { AtlasDayList } from "./AtlasDayList";
import { AtlasRail } from "./AtlasRail";
import { AtlasRoad } from "./AtlasRoad";
import { AtlasWeeklyTargets } from "./AtlasWeeklyTargets";
import styles from "./atlas-frame.module.css";

export function AtlasTodayFrame({
  hero,
  week,
  day,
}: TodayFrameProps): ReactElement {
  const [frame, width] = useElementWidth();
  const { sizesPx } = useTheme().scale;
  const span = atlasFrameSpanAt(width, sizesPx);
  return (
    <div
      ref={frame}
      className={styles["frame"]}
      data-style="atlas"
      data-span={span}
    >
      <div className={styles["top"]}>
        <TodayHero {...hero} />
      </div>
      <div className={styles["rail"]}>
        <AtlasRail
          records={hero.records}
          today={hero.today}
          span={span}
          logged={day}
        />
      </div>
      <div className={styles["rest"]}>
        <AtlasWeeklyTargets
          isoWeek={week.isoWeek}
          through={week.through}
          today={week.today}
          onEditGoals={week.onEditGoals}
        />
        <AtlasRoad date={week.through} today={week.today} />
        <AtlasDayList {...day} />
      </div>
    </div>
  );
}
