import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type RefObject,
} from "react";

const FOCUSABLE = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "textarea:not([disabled])",
  "select:not([disabled])",
  "video[controls]",
  "audio[controls]",
  "iframe",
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

export interface ModalFocus {
  readonly container: RefObject<HTMLDivElement | null>;
  readonly keepFocusInside: (event: ReactKeyboardEvent<HTMLElement>) => void;
}

export function useModalFocus(onClose: () => void): ModalFocus {
  const container = useRef<HTMLDivElement>(null);
  const [trigger] = useState(focusedElement);
  const close = useRef(onClose);

  useEffect(() => {
    close.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const element = container.current;
    if (element && !element.contains(document.activeElement)) {
      (focusableElementsOf(element)[0] ?? element).focus();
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

  const keepFocusInside = (event: ReactKeyboardEvent<HTMLElement>): void => {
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

  return { container, keepFocusInside };
}
