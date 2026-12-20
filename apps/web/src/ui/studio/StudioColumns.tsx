import type { ReactElement, ReactNode } from "react";
import styles from "./StudioColumns.module.css";

export interface StudioColumnsProps {
  main: ReactNode;
  side: ReactNode;
  fill?: boolean;
}

export function StudioColumns({
  main,
  side,
  fill = false,
}: StudioColumnsProps): ReactElement {
  return (
    <div className={styles["columns"]} data-fill={fill}>
      <div className={styles["main"]}>{main}</div>
      <div className={styles["side"]}>{side}</div>
    </div>
  );
}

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
