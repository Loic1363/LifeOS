import type {
  CalendarDateText,
  DaySummary,
  LoggedWeight,
  WeightPlanResponse,
} from "@lifeos/contracts";
import { FlagIcon } from "@solar-icons/react/linear/flag";
import { ScaleIcon } from "@solar-icons/react/linear/scale";
import { WidgetIcon } from "@solar-icons/react/linear/widget";

export const BODY_TABS = ["weight", "plan", "patterns"] as const;

export type BodyTab = (typeof BODY_TABS)[number];

const FIRST: BodyTab = "weight";

export const BODY_GLYPHS = {
  weight: ScaleIcon,
  plan: FlagIcon,
  patterns: WidgetIcon,
} as const;

export interface BodyTabData {
  readonly today: CalendarDateText;
  readonly weights: readonly LoggedWeight[];
  readonly plan: WeightPlanResponse;
  readonly freshStartDate: CalendarDateText | null;
  readonly days: readonly DaySummary[];
}

export function bodyTabOf(requested: string | null): BodyTab {
  return BODY_TABS.find((tab) => tab === requested) ?? FIRST;
}

export function addressedBodyTab(tab: string): string | null {
  return tab === FIRST ? null : tab;
}
