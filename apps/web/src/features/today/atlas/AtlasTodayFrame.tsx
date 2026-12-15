import type { ReactElement } from "react";
import { useElementWidth, useTheme } from "../../../ui";
import type { TodayFrameProps } from "../today-frame";
import { TodayHero } from "../TodayHero";
import { atlasFrameSpanAt } from "./atlas-frame";
import { AtlasDayList } from "./AtlasDayList";
import { AtlasRail } from "./AtlasRail";
import { AtlasWeeklyTargets } from "./AtlasWeeklyTargets";
import styles from "./atlas-frame.module.css";
import { useLeadHeight } from "./use-lead-height";

export function AtlasTodayFrame({
  hero,
  week,
  day,
}: TodayFrameProps): ReactElement {
  const [frame, width] = useElementWidth();
  const { rail, top, targets } = useLeadHeight();
  const { sizesPx } = useTheme().scale;
  const span = atlasFrameSpanAt(width, sizesPx);
  return (
    <div
      ref={frame}
      className={styles["frame"]}
      data-style="atlas"
      data-span={span}
    >
      <div ref={top} className={styles["top"]}>
        <TodayHero {...hero} />
      </div>
      <div className={styles["rail"]}>
        <AtlasRail
          railRef={rail}
          records={hero.records}
          today={hero.today}
          span={span}
          logged={day}
          shownDay={week.through}
        />
      </div>
      <div className={styles["rest"]}>
        <div ref={targets} data-part="weekly-targets">
          <AtlasWeeklyTargets
            isoWeek={week.isoWeek}
            through={week.through}
            today={week.today}
            onEditGoals={week.onEditGoals}
          />
        </div>
        <AtlasDayList {...day} />
      </div>
    </div>
  );
}
