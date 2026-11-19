import { AltArrowLeftIcon } from "@solar-icons/react/linear/alt-arrow-left";
import { AltArrowRightIcon } from "@solar-icons/react/linear/alt-arrow-right";
import { CloseIcon } from "@solar-icons/react/linear/close";
import { useEffect, useRef, type ReactElement, type ReactNode } from "react";
import { Icon } from "../Icon/Icon";
import { IconButton } from "../IconButton/IconButton";
import { useModalFocus } from "../overlay/use-modal-focus";
import styles from "./FullScreenViewer.module.css";

export interface FullScreenViewerProps {
  label: string;
  title: string;
  detail?: string;
  actions?: ReactNode;
  previousLabel?: string;
  nextLabel?: string;
  closeLabel?: string;
  onPrevious?: () => void;
  onNext?: () => void;
  onClose: () => void;
  children: ReactNode;
}

interface Steps {
  onPrevious: (() => void) | undefined;
  onNext: (() => void) | undefined;
}

function useArrowKeys(steps: Steps): void {
  const latest = useRef(steps);

  useEffect(() => {
    latest.current = steps;
  });

  useEffect(() => {
    const step = (event: KeyboardEvent): void => {
      if (event.key === "ArrowLeft") {
        latest.current.onPrevious?.();
      }
      if (event.key === "ArrowRight") {
        latest.current.onNext?.();
      }
    };
    document.addEventListener("keydown", step);
    return () => {
      document.removeEventListener("keydown", step);
    };
  }, []);
}

export function FullScreenViewer({
  label,
  title,
  detail,
  actions,
  previousLabel = "Previous",
  nextLabel = "Next",
  closeLabel = "Close",
  onPrevious,
  onNext,
  onClose,
  children,
}: FullScreenViewerProps): ReactElement {
  const { container, keepFocusInside } = useModalFocus(onClose);
  useArrowKeys({ onPrevious, onNext });
  return (
    <div
      ref={container}
      className={styles["viewer"]}
      role="dialog"
      aria-modal="true"
      aria-label={label}
      tabIndex={-1}
      onKeyDown={keepFocusInside}
    >
      <header className={styles["bar"]}>
        <div className={styles["text"]}>
          <h2 className={styles["title"]}>{title}</h2>
          {detail !== undefined && <p className={styles["detail"]}>{detail}</p>}
        </div>
        <div className={styles["actions"]}>
          {actions}
          <IconButton
            icon={<Icon glyph={CloseIcon} />}
            label={closeLabel}
            onClick={onClose}
          />
        </div>
      </header>
      <div className={styles["stage"]}>
        {onPrevious !== undefined && (
          <span className={styles["step"]} data-side="previous">
            <IconButton
              icon={<Icon glyph={AltArrowLeftIcon} />}
              label={previousLabel}
              onClick={onPrevious}
            />
          </span>
        )}
        <div className={styles["content"]}>{children}</div>
        {onNext !== undefined && (
          <span className={styles["step"]} data-side="next">
            <IconButton
              icon={<Icon glyph={AltArrowRightIcon} />}
              label={nextLabel}
              onClick={onNext}
            />
          </span>
        )}
      </div>
    </div>
  );
}
