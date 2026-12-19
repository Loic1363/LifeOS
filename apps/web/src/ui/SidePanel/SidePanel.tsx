import { CloseIcon } from "@solar-icons/react/linear/close";
import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactElement,
  type ReactNode,
} from "react";
import { useNarrowViewport } from "../AppShell/use-narrow-viewport";
import { Icon } from "../Icon/Icon";
import { IconButton } from "../IconButton/IconButton";
import styles from "./SidePanel.module.css";
import { useWording } from "../wording/WordingProvider";

export interface SidePanelProps {
  open: boolean;
  label: string;
  header?: ReactNode;
  footer?: ReactNode;
  closeLabel?: string;
  onClose: () => void;
  children: ReactNode;
}

const FOCUSABLE = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "textarea:not([disabled])",
  "select:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(", ");

function focusableElementsOf(container: HTMLElement): HTMLElement[] {
  return [...container.querySelectorAll<HTMLElement>(FOCUSABLE)];
}

function focusedElement(): HTMLElement | null {
  return document.activeElement instanceof HTMLElement
    ? document.activeElement
    : null;
}

function OpenSidePanel({
  label,
  header,
  footer,
  closeLabel,
  onClose,
  children,
}: Omit<SidePanelProps, "open">): ReactElement {
  const { common } = useWording().messages;
  const narrow = useNarrowViewport();
  const panel = useRef<HTMLDivElement>(null);
  const [trigger] = useState(focusedElement);
  const close = useRef(onClose);

  useEffect(() => {
    close.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const container = panel.current;
    if (container && !container.contains(document.activeElement)) {
      (focusableElementsOf(container)[0] ?? container).focus();
    }
    return () => {
      if (trigger?.isConnected) {
        trigger.focus();
      }
    };
  }, [trigger]);

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        close.current();
      }
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, []);

  const keepFocusInside = (event: ReactKeyboardEvent<HTMLDivElement>): void => {
    if (event.key !== "Tab") {
      return;
    }
    const focusable = focusableElementsOf(event.currentTarget);
    const first = focusable[0];
    const last = focusable.at(-1);
    if (first === undefined || last === undefined) {
      event.preventDefault();
      return;
    }
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  const layout = narrow ? "narrow" : "wide";

  return (
    <>
      <div
        className={styles["backdrop"]}
        data-layout={layout}
        data-testid="panel-backdrop"
        onClick={onClose}
      />
      <div
        ref={panel}
        className={styles["panel"]}
        data-layout={layout}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        onKeyDown={keepFocusInside}
      >
        <header className={styles["header"]}>
          <div className={styles["headerContent"]}>{header}</div>
          <IconButton
            icon={<Icon glyph={CloseIcon} />}
            label={closeLabel ?? common.close}
            onClick={onClose}
          />
        </header>
        <div className={styles["body"]}>{children}</div>
        {footer !== undefined && (
          <footer className={styles["footer"]}>{footer}</footer>
        )}
      </div>
    </>
  );
}

export function SidePanel({
  open,
  ...panel
}: SidePanelProps): ReactElement | null {
  return open ? <OpenSidePanel {...panel} /> : null;
}
