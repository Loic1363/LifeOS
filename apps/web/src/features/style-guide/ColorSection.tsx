import type { ReactElement } from "react";
import { areaNames, type CustomPropertyName } from "../../style";
import { areaLabels } from "../../ui";
import { GuideGroup, GuideSection, TokenCaption } from "./guide-layout";
import { cssVariable, useGuideTokens, type GuideToken } from "./guide-tokens";
import styles from "./style-guide.module.css";

interface ColorGroup {
  readonly label: string;
  readonly prefixes: readonly CustomPropertyName[];
}

const NEUTRAL_GROUPS: readonly ColorGroup[] = [
  { label: "Surfaces", prefixes: ["--color-surface-"] },
  {
    label: "Hairlines and outlines",
    prefixes: ["--color-hairline", "--color-border-"],
  },
  { label: "Text", prefixes: ["--color-text-"] },
  {
    label: "Actions, focus, feedback and scrim",
    prefixes: [
      "--color-action-",
      "--color-focus-",
      "--color-feedback-",
      "--color-scrim",
    ],
  },
  { label: "Delta badges", prefixes: ["--color-delta-"] },
  {
    label: "System status · fine, to watch, problem, not known",
    prefixes: ["--color-status-"],
  },
  { label: "Status headline tones", prefixes: ["--color-headline-"] },
  { label: "Neutral area marker", prefixes: ["--color-marker-"] },
  { label: "Neutral day card", prefixes: ["--color-card-"] },
  {
    label: "Calendar · neutral color set and current time",
    prefixes: ["--color-calendar-"],
  },
  {
    label: "Home · neutral color of the home routines",
    prefixes: ["--color-home-"],
  },
  { label: "Illustration", prefixes: ["--color-illustration-"] },
  {
    label: "Pixel palette · character, scenes, badges, chest and coin",
    prefixes: ["--color-pixel-"],
  },
  {
    label: "Map · ground, water, green, roads, labels, track and markers",
    prefixes: ["--color-map-"],
  },
  { label: "Hatch · ground, line and track line", prefixes: ["--hatch-"] },
];

function ColorTokens({
  tokens,
}: {
  tokens: readonly GuideToken[];
}): ReactElement {
  return (
    <ul className={styles["tokenGrid"]}>
      {tokens.map((token) => (
        <li key={token.name} className={styles["token"]}>
          <span
            className={styles["swatch"]}
            style={{ background: cssVariable(token.name) }}
          />
          <TokenCaption token={token} />
        </li>
      ))}
    </ul>
  );
}

export function ColorSection(): ReactElement {
  const tokensStartingWith = useGuideTokens();
  return (
    <GuideSection
      title="Colors"
      description="Neutrals carry the interface. Area colors are reserved for area data and never used as decoration."
    >
      {NEUTRAL_GROUPS.map((group) => (
        <GuideGroup key={group.label} label={group.label}>
          <ColorTokens tokens={tokensStartingWith(...group.prefixes)} />
        </GuideGroup>
      ))}
      <GuideGroup label="Area strengths · the lighter bars and stacked parts of one area">
        <ColorTokens tokens={tokensStartingWith("--color-strength-")} />
      </GuideGroup>
      {areaNames.map((area) => (
        <GuideGroup key={area} label={`Area · ${areaLabels[area]}`}>
          <ColorTokens tokens={tokensStartingWith(`--color-area-${area}-`)} />
        </GuideGroup>
      ))}
    </GuideSection>
  );
}
