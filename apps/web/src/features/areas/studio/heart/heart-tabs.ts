import type { CalendarDateText, GarminDay } from "@lifeos/contracts";
import { BatteryChargeIcon } from "@solar-icons/react/linear/battery-charge";
import { HeartPulseIcon } from "@solar-icons/react/linear/heart-pulse";
import { PulseIcon } from "@solar-icons/react/linear/pulse";

export const HEART_TABS = ["resting", "stress", "body-battery"] as const;

export type HeartTab = (typeof HEART_TABS)[number];

const FIRST: HeartTab = "resting";

export const HEART_GLYPHS = {
  resting: HeartPulseIcon,
  stress: PulseIcon,
  "body-battery": BatteryChargeIcon,
} as const;

export const HEART_TAB_NAMES = {
  resting: "resting",
  stress: "stress",
  "body-battery": "bodyBattery",
} as const;

export interface HeartTabData {
  readonly today: CalendarDateText;
  readonly days: readonly GarminDay[];
}

export function heartTabOf(requested: string | null): HeartTab {
  return HEART_TABS.find((tab) => tab === requested) ?? FIRST;
}

export function addressedHeartTab(tab: string): string | null {
  return tab === FIRST ? null : tab;
}
