import type { ReactElement } from "react";
import { CalendarSection } from "./CalendarSection";
import { CardSection } from "./CardSection";
import { ChartSection } from "./ChartSection";
import { ColorSection } from "./ColorSection";
import { ComponentSection } from "./ComponentSection";
import { DayListSection } from "./DayListSection";
import { EntrySection } from "./EntrySection";
import { FilesSection } from "./FilesSection";
import { FreshStartGuideSection } from "./FreshStartSection";
import { GymFigureSection } from "./GymFigureSection";
import { LearningSection } from "./LearningSection";
import { PixelBadgeSection } from "./PixelBadgeSection";
import { PixelCharacterSection } from "./PixelCharacterSection";
import { PixelChestSection } from "./PixelChestSection";
import { PlansSection } from "./PlansSection";
import { SpacingSection, TypographySection } from "./ScaleSections";
import { SheetSection } from "./SheetSection";
import { UpdatesSection } from "./UpdatesSection";
import { StateSection } from "./StateSection";
import { StudioSection } from "./StudioSection";
import { TodayHeroSection } from "./TodayHeroSection";
import {
  FormatSection,
  QuantityFormatSection,
  SurfaceSection,
} from "./SurfaceSections";

export interface GuideSectionEntry {
  readonly slug: string;
  readonly label: string;
  readonly render: () => ReactElement;
}

export const GUIDE_SECTIONS: readonly GuideSectionEntry[] = [
  { slug: "colors", label: "Colors", render: () => <ColorSection /> },
  {
    slug: "typography",
    label: "Typography",
    render: () => <TypographySection />,
  },
  {
    slug: "spacing-and-radii",
    label: "Spacing and radii",
    render: () => <SpacingSection />,
  },
  {
    slug: "controls",
    label: "Controls",
    render: () => (
      <>
        <ComponentSection />
        <EntrySection />
      </>
    ),
  },
  {
    slug: "cards-and-sheets",
    label: "Cards and sheets",
    render: () => (
      <>
        <CardSection />
        <SheetSection />
      </>
    ),
  },
  {
    slug: "today-hero",
    label: "Today hero",
    render: () => <TodayHeroSection />,
  },
  { slug: "day-list", label: "Day list", render: () => <DayListSection /> },
  {
    slug: "charts-and-insights",
    label: "Charts and insights",
    render: () => (
      <>
        <ChartSection />
        <SurfaceSection />
      </>
    ),
  },
  { slug: "calendar", label: "Calendar", render: () => <CalendarSection /> },
  { slug: "routines", label: "Routines", render: () => <PlansSection /> },
  { slug: "learning", label: "Learning", render: () => <LearningSection /> },
  {
    slug: "gym-figures",
    label: "Gym figures",
    render: () => <GymFigureSection />,
  },
  {
    slug: "pixel-character",
    label: "Pixel character",
    render: () => <PixelCharacterSection />,
  },
  { slug: "badges", label: "Badges", render: () => <PixelBadgeSection /> },
  {
    slug: "chest-and-coin",
    label: "Chest and coin",
    render: () => <PixelChestSection />,
  },
  { slug: "files", label: "Files", render: () => <FilesSection /> },
  {
    slug: "updates-and-status",
    label: "Updates and status",
    render: () => <UpdatesSection />,
  },
  {
    slug: "fresh-start",
    label: "Fresh start",
    render: () => <FreshStartGuideSection />,
  },
  { slug: "studio", label: "Studio", render: () => <StudioSection /> },
  { slug: "states", label: "States", render: () => <StateSection /> },
  {
    slug: "formats",
    label: "Formats",
    render: () => (
      <>
        <FormatSection />
        <QuantityFormatSection />
      </>
    ),
  },
];

export const FIRST_GUIDE_SECTION = "colors";

const MOVED_GUIDE_SECTIONS: Readonly<Record<string, string>> = {
  colours: "colors",
  plans: "routines",
};

export function guideSectionNamed(
  slug: string | undefined,
): GuideSectionEntry | null {
  return GUIDE_SECTIONS.find((section) => section.slug === slug) ?? null;
}

export function movedGuideSection(slug: string | undefined): string | null {
  return slug !== undefined && Object.hasOwn(MOVED_GUIDE_SECTIONS, slug)
    ? (MOVED_GUIDE_SECTIONS[slug] ?? null)
    : null;
}
