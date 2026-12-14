import type {
  CalendarDateText,
  DayResponse,
  GymDayResponse,
  IsoWeekText,
  LearningDayResponse,
} from "@lifeos/contracts";
import type { DayList } from "./day-list";
import type { DayListHandlers } from "./DayList";
import type { TodayHeroProps } from "./today-hero";
import type { WeekRecap } from "./week-recap";

export interface TodayWeekProps {
  readonly recap: WeekRecap;
  readonly isoWeek: IsoWeekText | undefined;
  readonly through: CalendarDateText | undefined;
  readonly today: CalendarDateText | undefined;
  readonly onEditGoals: () => void;
}

export interface TodayDayProps extends DayListHandlers {
  readonly list: DayList | null;
  readonly agenda: string | null;
  readonly today: CalendarDateText | undefined;
  readonly day: DayResponse | undefined;
  readonly learning: LearningDayResponse | undefined;
  readonly gym: GymDayResponse | undefined;
  readonly onPlanRoutine?: (() => void) | undefined;
}

export interface TodayFrameProps {
  readonly hero: TodayHeroProps;
  readonly week: TodayWeekProps;
  readonly day: TodayDayProps;
}
