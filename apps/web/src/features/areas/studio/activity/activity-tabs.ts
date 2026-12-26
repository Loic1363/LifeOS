import type {
  CalendarDateText,
  GarminActivity,
  GarminDay,
  RunningWeek,
} from "@lifeos/contracts";
import { RunningIcon } from "@solar-icons/react/linear/running";
import { WalkingIcon } from "@solar-icons/react/linear/walking";

export const ACTIVITY_TABS = ["steps", "running"] as const;

export type ActivityTab = (typeof ACTIVITY_TABS)[number];

const FIRST: ActivityTab = "steps";

export const ACTIVITY_GLYPHS = {
  steps: WalkingIcon,
  running: RunningIcon,
} as const;

export interface RunningCriterion {
  readonly points: number;
  readonly maximum: number;
}

export interface ActivityTabData {
  readonly today: CalendarDateText;
  readonly days: readonly GarminDay[];
  readonly weeks: readonly RunningWeek[];
  readonly runs: readonly GarminActivity[];
  readonly goalKm: number | null;
  readonly criterion: RunningCriterion | null;
}

export function activityTabOf(requested: string | null): ActivityTab {
  return ACTIVITY_TABS.find((tab) => tab === requested) ?? FIRST;
}

export function addressedActivityTab(tab: string): string | null {
  return tab === FIRST ? null : tab;
}
