import { useId, type ReactElement, type ReactNode } from "react";
import { useModalFocus } from "../overlay/use-modal-focus";
import styles from "./Dialog.module.css";

export type DialogPresentation = "modal" | "inline";

export interface DialogProps {
  title: string;
  overline?: string;
  footer?: ReactNode;
  presentation?: DialogPresentation;
  onClose: () => void;
  children: ReactNode;
}

interface DialogSheetProps extends DialogProps {
  readonly modal: boolean;
}

function DialogSheet({
  title,
  overline,
  footer,
  modal,
  onClose,
  children,
}: DialogSheetProps): ReactElement {
  const titleId = useId();
  const focus = useModalFocus(modal ? onClose : () => undefined);
  return (
    <div
      ref={modal ? focus.container : undefined}
      className={styles["dialog"]}
      role="dialog"
      aria-modal={modal ? "true" : undefined}
      aria-labelledby={titleId}
      tabIndex={-1}
      onKeyDown={modal ? focus.keepFocusInside : undefined}
    >
      <header className={styles["header"]}>
        {overline !== undefined && (
          <p className={styles["overline"]}>{overline}</p>
        )}
        <h2 id={titleId} className={styles["title"]}>
          {title}
        </h2>
      </header>
      <div className={styles["body"]}>{children}</div>
      {footer !== undefined && (
        <footer className={styles["footer"]}>{footer}</footer>
      )}
    </div>
  );
}

export function Dialog(props: DialogProps): ReactElement {
  if (props.presentation === "inline") {
    return (
      <div className={styles["inline"]}>
        <DialogSheet {...props} modal={false} />
      </div>
    );
  }
  return (
    <div className={styles["backdrop"]}>
      <DialogSheet {...props} modal />
    </div>
  );
}
