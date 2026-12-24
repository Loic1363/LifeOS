import type {
  AreaInsightsResponse,
  CalendarDateText,
  DayMark,
  GarminDay,
} from "@lifeos/contracts";
import { ClockCircleIcon } from "@solar-icons/react/linear/clock-circle";
import { LayersMinimalisticIcon } from "@solar-icons/react/linear/layers-minimalistic";
import { MoonIcon } from "@solar-icons/react/linear/moon";
import { BedIcon } from "@solar-icons/react/linear/bed";
import type { SleepAverages } from "../recent-averages";

export const SLEEP_TABS = [
  "last-night",
  "duration",
  "stages",
  "schedule",
] as const;

export type SleepTab = (typeof SLEEP_TABS)[number];

const FIRST: SleepTab = "last-night";

const ALL_NIGHTS = "all-nights";

const TABS_OF_FORMER_VIEWS: Readonly<Record<string, SleepTab>> = {
  [ALL_NIGHTS]: "last-night",
  "7-nights": "last-night",
  "30-nights": "last-night",
  deep: "stages",
  rem: "stages",
  light: "stages",
  awake: "stages",
};

export const SLEEP_GLYPHS = {
  "last-night": MoonIcon,
  duration: ClockCircleIcon,
  stages: LayersMinimalisticIcon,
  schedule: BedIcon,
} as const;

export function sleepTabOf(requested: string | null): SleepTab {
  return (
    SLEEP_TABS.find((tab) => tab === requested) ??
    TABS_OF_FORMER_VIEWS[requested ?? ""] ??
    FIRST
  );
}

export function addressedSleepTab(tab: string): string | null {
  return tab === FIRST ? null : tab;
}

export function opensAllNights(requested: string | null): boolean {
  return requested === ALL_NIGHTS;
}

export interface SleepGoals {
  readonly nightlySleepMinutes: number | null;
  readonly bedtime: string | null;
}

export const NO_SLEEP_GOALS: SleepGoals = {
  nightlySleepMinutes: null,
  bedtime: null,
};

export interface SleepTabData {
  readonly today: CalendarDateText;
  readonly chosen: CalendarDateText;
  readonly nights: readonly GarminDay[];
  readonly history: readonly GarminDay[];
  readonly averages: SleepAverages;
  readonly insights: AreaInsightsResponse | undefined;
  readonly goals: SleepGoals;
  readonly dayMarks: readonly DayMark[];
}
