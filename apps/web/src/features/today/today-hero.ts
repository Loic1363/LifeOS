import type {
  AlcoholFreeStretchResponse,
  CalendarDateText,
  RecordsResponse,
  ScoreBuildUp,
  ScoreHistoryResponse,
  ScoreResponse,
  WeightPlanResponse,
} from "@lifeos/contracts";
import type { AreaName } from "../../style";
import type { KpiCardProps } from "../../ui";
import type { Entrance } from "./entrance";

export interface TodayHeroProps {
  readonly score: ScoreResponse | undefined;
  readonly history: ScoreHistoryResponse | undefined;
  readonly buildUp: ScoreBuildUp | null | undefined;
  readonly stretch: AlcoholFreeStretchResponse | undefined;
  readonly plan: WeightPlanResponse | undefined;
  readonly records: RecordsResponse | undefined;
  readonly today: CalendarDateText | undefined;
  readonly kpis: readonly KpiCardProps[];
  readonly entrance: Entrance;
  readonly now: () => Date;
  readonly onEditLastDrink: (day: CalendarDateText) => void;
  readonly onOpenArea?: ((area: AreaName) => void) | undefined;
}
