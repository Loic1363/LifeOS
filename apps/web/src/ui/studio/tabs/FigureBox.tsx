import {
  useId,
  useState,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
} from "react";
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
  boxAlign = "start",
  keepsOnTap = false,
  children,
}: {
  box: FigureBox | undefined;
  boxAlign?: "start" | "end";
  keepsOnTap?: boolean;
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
  const pointing = keepsOnTap
    ? {
        onPointerEnter: show,
        onPointerDown: show,
        onPointerLeave: ({ pointerType }: PointerEvent<HTMLElement>) => {
          if (pointerType !== "touch") {
            hide();
          }
        },
      }
    : { onMouseEnter: show, onMouseLeave: hide };
  return (
    <span className={styles["place"]}>
      <span
        className={styles["boxed"]}
        tabIndex={0}
        aria-describedby={boxId}
        data-part="figure-box"
        {...pointing}
        onFocus={show}
        onBlur={hide}
      >
        {children}
      </span>
      <span id={boxId} className={styles["text"]}>
        {boxText(box)}
      </span>
      {open && boxAlign === "start" && (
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
      {open && boxAlign === "end" && (
        <span className={styles["endAnchor"]} data-part="box-end">
          <ChartTooltip
            lead={box.lead}
            value={box.value}
            detail={box.detail}
            fitsText
            align="end"
            x={0}
            y={0}
            plotWidth={0}
          />
        </span>
      )}
    </span>
  );
}
