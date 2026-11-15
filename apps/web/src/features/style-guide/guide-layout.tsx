import type { ReactElement, ReactNode } from "react";
import type { GuideToken } from "./guide-tokens";
import styles from "./style-guide.module.css";

export interface GuideSectionProps {
  title: string;
  description?: string;
  children: ReactNode;
}

export function GuideSection({
  title,
  description,
  children,
}: GuideSectionProps): ReactElement {
  return (
    <section className={styles["section"]} aria-label={title}>
      <div className={styles["sectionHeader"]}>
        <h2 className={styles["sectionTitle"]}>{title}</h2>
        {description !== undefined && (
          <p className={styles["sectionDescription"]}>{description}</p>
        )}
      </div>
      {children}
    </section>
  );
}

export interface GuideGroupProps {
  label: string;
  children: ReactNode;
}

export function GuideGroup({ label, children }: GuideGroupProps): ReactElement {
  return (
    <div className={styles["group"]}>
      <h3 className={styles["groupLabel"]}>{label}</h3>
      {children}
    </div>
  );
}

export interface TokenCaptionProps {
  token: GuideToken;
}

export function TokenCaption({ token }: TokenCaptionProps): ReactElement {
  return (
    <span className={styles["tokenCaption"]}>
      <code className={styles["tokenName"]}>{token.name}</code>
      <span className={styles["tokenValue"]}>{token.value}</span>
    </span>
  );
}
