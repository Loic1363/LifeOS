import type { ReactElement } from "react";
import { breakpointsPx } from "../../style";
import { GuideGroup, GuideSection, TokenCaption } from "./guide-layout";
import { cssVariable, tokensStartingWith } from "./guide-tokens";
import styles from "./style-guide.module.css";

const BREAKPOINTS = [
  {
    name: "Narrow layout",
    rule: `below ${String(breakpointsPx.narrow)} px`,
  },
  {
    name: "Two columns",
    rule: `from ${String(breakpointsPx.split)} px`,
  },
  {
    name: "Wide gutters",
    rule: `from ${String(breakpointsPx.wide)} px`,
  },
] as const;

const TYPE_SAMPLE = "Sleep 7 h 42 min, from 23:10 to 06:52";

export function TypographySection(): ReactElement {
  return (
    <GuideSection
      title="Typography"
      description="Onest for all text. Small section labels use Onest at weight 500 in the muted colour. Numbers in KPIs, charts and tables use the tabular figures of Onest."
    >
      <GuideGroup label="Type scale">
        <ul className={styles["stack"]}>
          {tokensStartingWith("--text-").map((token) => (
            <li key={token.name} className={styles["typeRow"]}>
              <span
                className={styles["typeSample"]}
                style={{ font: cssVariable(token.name) }}
              >
                {TYPE_SAMPLE}
              </span>
              <TokenCaption token={token} />
            </li>
          ))}
        </ul>
      </GuideGroup>
      <GuideGroup label="Families">
        <ul className={styles["stack"]}>
          {tokensStartingWith("--font-").map((token) => (
            <li key={token.name}>
              <TokenCaption token={token} />
            </li>
          ))}
        </ul>
      </GuideGroup>
    </GuideSection>
  );
}

export function SpacingSection(): ReactElement {
  return (
    <GuideSection
      title="Spacing, layout and radii"
      description="Spacing follows a 4 px grid. Content fills the width beside the sidebar between two gutters, up to the widest content size, and is centered beyond. Radii stay small, and cards use hairlines instead of shadows."
    >
      <GuideGroup label="Layout">
        <ul className={styles["tokenGrid"]}>
          {tokensStartingWith("--gutter-").map((token) => (
            <li key={token.name} className={styles["token"]}>
              <TokenCaption token={token} />
            </li>
          ))}
          {BREAKPOINTS.map(({ name, rule }) => (
            <li key={name} className={styles["token"]}>
              <span className={styles["tokenCaption"]}>
                <code className={styles["tokenName"]}>{name}</code>
                <span className={styles["tokenValue"]}>{rule}</span>
              </span>
            </li>
          ))}
        </ul>
      </GuideGroup>
      <GuideGroup label="Spacing">
        <ul className={styles["stack"]}>
          {tokensStartingWith("--space-").map((token) => (
            <li key={token.name} className={styles["spacingRow"]}>
              <TokenCaption token={token} />
              <span
                className={styles["spacingBar"]}
                style={{ width: cssVariable(token.name) }}
              />
            </li>
          ))}
        </ul>
      </GuideGroup>
      <GuideGroup label="Radii">
        <ul className={styles["tokenGrid"]}>
          {tokensStartingWith("--radius-").map((token) => (
            <li key={token.name} className={styles["token"]}>
              <span
                className={styles["radiusSample"]}
                style={{ borderRadius: cssVariable(token.name) }}
              />
              <TokenCaption token={token} />
            </li>
          ))}
        </ul>
      </GuideGroup>
      <GuideGroup label="Borders, sizes, motion and opacity">
        <ul className={styles["tokenGrid"]}>
          {tokensStartingWith(
            "--border-",
            "--size-",
            "--proportion-",
            "--motion-",
            "--opacity-",
          ).map((token) => (
            <li key={token.name} className={styles["token"]}>
              <TokenCaption token={token} />
            </li>
          ))}
        </ul>
      </GuideGroup>
    </GuideSection>
  );
}
