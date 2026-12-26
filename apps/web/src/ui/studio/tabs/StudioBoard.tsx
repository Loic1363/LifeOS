import {
  useCallback,
  useMemo,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import { RowPlotContext, sameRowPlot, type RowPlot } from "./row-plot";
import styles from "./StudioBoard.module.css";

export type BoardLayout = "thirds" | "wide-first" | "wide-last" | "whole";

export function StudioBoard({
  fills = false,
  children,
}: {
  fills?: boolean;
  children: ReactNode;
}): ReactElement {
  return (
    <div
      className={styles["board"]}
      data-part="board"
      data-fills={fills || undefined}
    >
      {children}
    </div>
  );
}

export function BoardStack({
  children,
}: {
  children: ReactNode;
}): ReactElement {
  return <div className={styles["stack"]}>{children}</div>;
}

function AlignedRow({
  layout,
  packed,
  children,
}: {
  layout: BoardLayout;
  packed: boolean;
  children: ReactNode;
}): ReactElement {
  const [plot, setPlot] = useState<RowPlot | null>(null);
  const report = useCallback((next: RowPlot) => {
    setPlot((before) => (sameRowPlot(before, next) ? before : next));
  }, []);
  const sharing = useMemo(() => ({ plot, report }), [plot, report]);
  return (
    <RowPlotContext.Provider value={sharing}>
      <div
        className={styles["row"]}
        data-layout={layout}
        data-part="board-row"
        data-plots={packed ? "packed" : "aligned"}
      >
        {children}
      </div>
    </RowPlotContext.Provider>
  );
}

export function BoardRow({
  layout,
  alignPlots = false,
  packed = false,
  children,
}: {
  layout: BoardLayout;
  alignPlots?: boolean;
  packed?: boolean;
  children: ReactNode;
}): ReactElement {
  if (alignPlots) {
    return (
      <AlignedRow layout={layout} packed={packed}>
        {children}
      </AlignedRow>
    );
  }
  return (
    <div className={styles["row"]} data-layout={layout} data-part="board-row">
      {children}
    </div>
  );
}
