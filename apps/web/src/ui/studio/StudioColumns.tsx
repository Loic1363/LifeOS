import type { ReactElement, ReactNode } from "react";
import styles from "./StudioColumns.module.css";

export interface RingBesideProps {
  ring: ReactNode;
  title: string;
  children: ReactNode;
}

export function RingBeside({
  ring,
  title,
  children,
}: RingBesideProps): ReactElement {
  return (
    <section className={styles["beside"]}>
      {ring}
      <div className={styles["words"]}>
        <h2 className={styles["title"]}>{title}</h2>
        {children}
      </div>
    </section>
  );
}

export function StudioNote({
  children,
}: {
  children: ReactNode;
}): ReactElement {
  return <p className={styles["note"]}>{children}</p>;
}
