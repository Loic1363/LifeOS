import { useId, useState, type ReactElement, type ReactNode } from "react";
import { ChartTooltip } from "../../charts/ChartFrame";
import styles from "./FigureBox.module.css";

export interface FigureBox {
  readonly lead: string;
  readonly value: string;
  readonly detail?: string | undefined;
}

function boxText({ lead, value, detail }: FigureBox): string {
  return [lead, value, ...(detail === undefined ? [] : [detail])].join(" · ");
}

export function Boxed({
  box,
  children,
}: {
  box: FigureBox | undefined;
  children: ReactNode;
}): ReactElement {
  const [open, setOpen] = useState(false);
  const boxId = useId();
  if (box === undefined) {
    return <>{children}</>;
  }
  const show = (): void => {
    setOpen(true);
  };
  const hide = (): void => {
    setOpen(false);
  };
  return (
    <span className={styles["place"]}>
      <span
        className={styles["boxed"]}
        tabIndex={0}
        aria-describedby={boxId}
        data-part="figure-box"
        onMouseEnter={show}
        onMouseLeave={hide}
        onFocus={show}
        onBlur={hide}
      >
        {children}
      </span>
      <span id={boxId} className={styles["text"]}>
        {boxText(box)}
      </span>
      {open && (
        <ChartTooltip
          lead={box.lead}
          value={box.value}
          detail={box.detail}
          fitsText
          x={0}
          y={0}
          plotWidth={Number.POSITIVE_INFINITY}
        />
      )}
    </span>
  );
}
