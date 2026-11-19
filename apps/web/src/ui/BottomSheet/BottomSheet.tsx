import type { ReactElement, ReactNode } from "react";
import { useModalFocus } from "../overlay/use-modal-focus";
import styles from "./BottomSheet.module.css";

export interface BottomSheetProps {
  open: boolean;
  label: string;
  heading?: ReactNode;
  onClose: () => void;
  children: ReactNode;
}

function OpenBottomSheet({
  label,
  heading,
  onClose,
  children,
}: Omit<BottomSheetProps, "open">): ReactElement {
  const { container, keepFocusInside } = useModalFocus(onClose);
  return (
    <>
      <div
        className={styles["backdrop"]}
        data-testid="sheet-backdrop"
        onClick={onClose}
      />
      <div
        ref={container}
        className={styles["sheet"]}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        onKeyDown={keepFocusInside}
      >
        <span className={styles["grip"]} aria-hidden="true" />
        {heading !== undefined && (
          <div className={styles["heading"]}>{heading}</div>
        )}
        <div className={styles["body"]}>{children}</div>
      </div>
    </>
  );
}

export function BottomSheet({
  open,
  ...sheet
}: BottomSheetProps): ReactElement | null {
  return open ? <OpenBottomSheet {...sheet} /> : null;
}
