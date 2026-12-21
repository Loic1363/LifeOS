import type { ReactElement, ReactNode } from "react";
import styles from "./StudioBoard.module.css";

export type BoardLayout = "figures" | "charts" | "halves";

export function StudioBoard({
  children,
}: {
  children: ReactNode;
}): ReactElement {
  return <div className={styles["board"]}>{children}</div>;
}

export function BoardStack({
  children,
}: {
  children: ReactNode;
}): ReactElement {
  return <div className={styles["stack"]}>{children}</div>;
}

export function BoardRow({
  layout,
  children,
}: {
  layout: BoardLayout;
  children: ReactNode;
}): ReactElement {
  return (
    <div className={styles["row"]} data-layout={layout}>
      {children}
    </div>
  );
}
