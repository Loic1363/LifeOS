import type { ReactElement, ReactNode } from "react";
import { useModalFocus } from "../overlay/use-modal-focus";
import styles from "./StudioPopover.module.css";

export interface StudioPopoverProps {
  label: string;
  onClose: () => void;
  children: ReactNode;
}

export function StudioPopover({
  label,
  onClose,
  children,
}: StudioPopoverProps): ReactElement {
  const { container, keepFocusInside } = useModalFocus(onClose);
  return (
    <>
      <div
        className={styles["outside"]}
        data-testid="popover-outside"
        onClick={onClose}
      />
      <div
        ref={container}
        className={styles["popover"]}
        role="dialog"
        aria-label={label}
        tabIndex={-1}
        onKeyDown={keepFocusInside}
      >
        {children}
      </div>
    </>
  );
}
