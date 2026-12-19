import type { GarminDay } from "@lifeos/contracts";
import { ChartIcon } from "@solar-icons/react/linear/chart";
import { LayersMinimalisticIcon } from "@solar-icons/react/linear/layers-minimalistic";
import { ListIcon } from "@solar-icons/react/linear/list";
import { MoonIcon } from "@solar-icons/react/linear/moon";
import type { Wording } from "../../../style";
import type {
  IconGlyph,
  PhoneTab,
  SourceEntry,
  SourceSection,
  StageName,
} from "../../../ui";
import type { AreaViews } from "../area-views";
import { lastDays } from "../garmin-view";
import { sleepAveragesOf, type SleepAverages } from "./recent-averages";
import {
  averageScoreText,
  scoreOf,
  SHORT_NIGHTS,
  STAGES,
  stageSecondsOf,
} from "./sleep-figures";

export const SLEEP_VIEWS = [
  "last-night",
  "all-nights",
  "deep",
  "rem",
  "light",
  "awake",
  "7-nights",
  "30-nights",
] as const;

export type SleepSubView = (typeof SLEEP_VIEWS)[number];

const FIRST: SleepSubView = "last-night";

export function sleepViewNamed(requested: string | null): SleepSubView {
  return SLEEP_VIEWS.find((view) => view === requested) ?? FIRST;
}

export function addressedNightView(view: string): string | null {
  return view === FIRST ? null : view;
}

export function stageNamed(view: SleepSubView): StageName | null {
  return STAGES.find((stage) => stage === view) ?? null;
}

export function sleepLabelOf(
  view: SleepSubView,
  { messages }: Wording,
): string {
  const { views } = messages.studioSleep;
  switch (view) {
    case "last-night":
      return views.lastNight;
    case "all-nights":
      return views.allNights;
    case "7-nights":
      return views.week;
    case "30-nights":
      return views.month;
    default:
      return views[view];
  }
}

function valueOf(
  view: SleepSubView,
  days: readonly GarminDay[],
  averages: SleepAverages,
  wording: Wording,
): string | undefined {
  const latest = days.at(-1);
  if (latest === undefined) {
    return undefined;
  }
  const stage = stageNamed(view);
  if (stage !== null) {
    const seconds =
      latest.sleep === null ? null : stageSecondsOf(latest.sleep, stage);
    return seconds === null
      ? undefined
      : wording.formats.formatDuration(seconds);
  }
  switch (view) {
    case "last-night": {
      const score = scoreOf(latest);
      return score === null ? undefined : String(score);
    }
    case "all-nights":
      return String(days.filter(({ sleep }) => sleep !== null).length);
    case "7-nights":
      return averageScoreText(
        sleepAveragesOf(lastDays(days, SHORT_NIGHTS)).score,
      );
    default:
      return averageScoreText(averages.score);
  }
}

const GLYPHS: Partial<Readonly<Record<SleepSubView, IconGlyph>>> = {
  "last-night": MoonIcon,
  "all-nights": ListIcon,
};

export function sleepSections(
  days: readonly GarminDay[],
  averages: SleepAverages,
  views: AreaViews,
  wording: Wording,
): readonly SourceSection[] {
  const { sections } = wording.messages.studioSleep;
  const entry = (view: SleepSubView): SourceEntry => {
    const glyph = GLYPHS[view];
    return {
      key: view,
      label: sleepLabelOf(view, wording),
      href: views.hrefOf(addressedNightView(view)),
      value: valueOf(view, days, averages, wording),
      ...(glyph === undefined ? {} : { glyph }),
    };
  };
  return [
    {
      key: "first",
      label: null,
      entries: [entry("last-night"), entry("all-nights")],
    },
    { key: "stages", label: sections.stages, entries: STAGES.map(entry) },
    {
      key: "averages",
      label: sections.averages,
      entries: [entry("7-nights"), entry("30-nights")],
    },
  ];
}

export function sleepTabs(wording: Wording): readonly PhoneTab[] {
  const { sections } = wording.messages.studioSleep;
  return [
    {
      key: "last-night",
      label: sleepLabelOf("last-night", wording),
      glyph: MoonIcon,
      entries: ["last-night"],
    },
    {
      key: "all-nights",
      label: sleepLabelOf("all-nights", wording),
      glyph: ListIcon,
      entries: ["all-nights"],
    },
    {
      key: "stages",
      label: sections.stages,
      glyph: LayersMinimalisticIcon,
      entries: STAGES,
    },
    {
      key: "averages",
      label: sections.averages,
      glyph: ChartIcon,
      entries: ["7-nights", "30-nights"],
    },
  ];
}
