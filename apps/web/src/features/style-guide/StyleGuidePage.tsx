import type { ReactElement } from "react";
import { CalendarSection } from "./CalendarSection";
import { CardSection } from "./CardSection";
import { ChartSection } from "./ChartSection";
import { ColorSection } from "./ColorSection";
import { ComponentSection } from "./ComponentSection";
import { EntrySection } from "./EntrySection";
import { GymFigureSection } from "./GymFigureSection";
import { LearningSection } from "./LearningSection";
import { PixelBadgeSection } from "./PixelBadgeSection";
import { PixelCharacterSection } from "./PixelCharacterSection";
import { PixelChestSection } from "./PixelChestSection";
import { SpacingSection, TypographySection } from "./ScaleSections";
import { SheetSection } from "./SheetSection";
import { StateSection } from "./StateSection";
import styles from "./style-guide.module.css";
import {
  FormatSection,
  QuantityFormatSection,
  SurfaceSection,
} from "./SurfaceSections";

export function StyleGuidePage(): ReactElement {
  return (
    <div className={styles["page"]}>
      <div className={styles["intro"]}>
        <h1 className={styles["title"]}>Style guide</h1>
        <p className={styles["lead"]}>
          Every token and component of the LifeOS design system. Screens are
          built from these shared decisions and nothing else.
        </p>
      </div>
      <ColorSection />
      <TypographySection />
      <SpacingSection />
      <ComponentSection />
      <EntrySection />
      <CardSection />
      <SheetSection />
      <ChartSection />
      <CalendarSection />
      <LearningSection />
      <GymFigureSection />
      <PixelCharacterSection />
      <PixelBadgeSection />
      <PixelChestSection />
      <SurfaceSection />
      <StateSection />
      <FormatSection />
      <QuantityFormatSection />
    </div>
  );
}
