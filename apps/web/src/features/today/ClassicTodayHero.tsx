import type { ReactElement } from "react";
import {
  HeroCard,
  KpiCard,
  MilestoneCard,
  TrendChart,
  useWording,
} from "../../ui";
import { AlcoholFreeTimer } from "./AlcoholFreeTimer";
import { hero } from "./hero";
import { milestoneCard } from "./milestone";
import styles from "./today.module.css";
import type { TodayHeroProps } from "./today-hero";

export function ClassicTodayHero({
  score,
  history,
  buildUp,
  stretch,
  plan,
  records,
  today,
  kpis,
  now,
  onEditLastDrink,
}: TodayHeroProps): ReactElement {
  const wording = useWording();
  const { regions } = wording.messages.today;
  const evolution = hero({ score, history, buildUp }, wording);
  const milestone = milestoneCard({ plan, records, today }, wording);
  return (
    <div className={styles["sheet"]}>
      <section className={styles["hero"]} aria-label={regions.progress}>
        <HeroCard {...evolution.card} surface="plain">
          <TrendChart {...evolution.chart} size="tall" />
        </HeroCard>
      </section>

      <section className={styles["timer"]} aria-label={regions.alcoholFree}>
        <AlcoholFreeTimer
          stretch={stretch}
          now={now}
          onEditLastDrink={onEditLastDrink}
        />
      </section>

      <section className={styles["kpis"]} aria-label={regions.keyFigures}>
        {kpis.map((kpi) => (
          <div key={kpi.label} className={styles["kpi"]}>
            <KpiCard {...kpi} surface="plain" />
          </div>
        ))}
      </section>

      <section
        className={styles["aside"]}
        aria-label={regions.milestoneAndRecords}
      >
        <MilestoneCard {...milestone} surface="plain" />
      </section>
    </div>
  );
}
