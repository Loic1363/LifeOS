import type { SocialResponse } from "@lifeos/contracts";
import type { Wording } from "../../../../style";
import type { TabBar } from "../../../../ui";
import { clockOf } from "./social-clock";
import type { SocialTab } from "./social-tabs";

export interface SocialTabSummary {
  readonly value: string;
  readonly unit: string;
  readonly bars: readonly TabBar[];
  readonly keep: "newest" | "first";
}

const NO_VALUE = "–";

export function socialTabSummaryOf(
  tab: SocialTab,
  social: SocialResponse,
  { messages }: Wording,
): SocialTabSummary {
  const words = messages.studioSocialTabs.tabUnits;
  switch (tab) {
    case "outings":
      return {
        value: String(social.outings.thisWeek),
        unit: words.ofGoal(social.weeklyGoal),
        bars: social.outings.weeks.map((week) => ({
          key: week.week,
          value: week.count,
          strong: week.count >= social.weeklyGoal,
        })),
        keep: "newest",
      };
    case "people":
      return {
        value: String(social.people.seen.length),
        unit: words.seen,
        bars: social.people.seen.map((seen, index) => ({
          key: String(seen.person.id),
          value: seen.outings,
          strong: index === 0,
        })),
        keep: "first",
      };
    case "evenings": {
      const { averageHome, durations } = social.evenings;
      return {
        value: averageHome === null ? NO_VALUE : clockOf(averageHome),
        unit: words.home,
        bars: durations.map((length, index) => ({
          key: `${length.date}-${String(index)}`,
          value: length.minutes,
          strong: index === durations.length - 1,
        })),
        keep: "newest",
      };
    }
    case "score":
      return {
        value: String(social.score.points),
        unit: words.ofMaximum(social.score.maximum),
        bars: social.score.weeks.map((week) => ({
          key: week.week,
          value: week.points,
          strong: week.reachedGoal,
        })),
        keep: "newest",
      };
  }
}
