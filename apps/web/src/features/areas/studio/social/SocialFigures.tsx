import type { ReactElement, ReactNode } from "react";
import styles from "./social-figures.module.css";

export function SocialFigures({
  children,
}: {
  children: ReactNode;
}): ReactElement {
  return (
    <div className={styles["figures"]} data-part="social-figures">
      {children}
    </div>
  );
}
