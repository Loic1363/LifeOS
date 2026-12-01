import type { ReactElement } from "react";
import { ClassicTodayHero } from "../today/ClassicTodayHero";
import { SourceTodayHero } from "../today/source/SourceTodayHero";
import { GuideGroup, GuideSection } from "./guide-layout";
import { HERO_SAMPLE } from "./today-hero-samples";

export function TodayHeroSection(): ReactElement {
  return (
    <GuideSection
      title="Today hero"
      description="The top block of Today in each style, drawn from the same sample day, in the theme chosen above. Classic is the reference; Source redesigns this block only and keeps every other component of Classic. Source lays itself out from its own width, so it also fits a Compare pane; Classic follows the width of the window and needs the full width of the guide."
    >
      <GuideGroup label="Classic · score with its pillars as bars, the trend, the timer, the milestone and records, six key figures">
        <ClassicTodayHero {...HERO_SAMPLE} />
      </GuideGroup>
      <GuideGroup label="Source · score with its change and biggest gain, three rings, the pillars stacked week by week, the right column without lines, five key figures on a band">
        <SourceTodayHero {...HERO_SAMPLE} />
      </GuideGroup>
    </GuideSection>
  );
}
