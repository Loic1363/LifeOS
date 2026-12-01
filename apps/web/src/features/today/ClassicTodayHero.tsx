import type { ReactElement } from "react";
import { HeroCard, KpiCard, MilestoneCard, TrendChart } from "../../ui";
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
  const evolution = hero({ score, history, buildUp });
  const milestone = milestoneCard({ plan, records, today });
  return (
    <div className={styles["sheet"]}>
      <section className={styles["hero"]} aria-label="Progress">
        <HeroCard {...evolution.card} surface="plain">
          <TrendChart {...evolution.chart} size="tall" />
        </HeroCard>
      </section>

      <section className={styles["timer"]} aria-label="Alcohol-free stretch">
        <AlcoholFreeTimer
          stretch={stretch}
          now={now}
          onEditLastDrink={onEditLastDrink}
        />
      </section>

      <section className={styles["kpis"]} aria-label="Key figures">
        {kpis.map((kpi) => (
          <div key={kpi.label} className={styles["kpi"]}>
            <KpiCard {...kpi} surface="plain" />
          </div>
        ))}
      </section>

      <section className={styles["aside"]} aria-label="Milestone and records">
        <MilestoneCard {...milestone} surface="plain" />
      </section>
    </div>
  );
}
