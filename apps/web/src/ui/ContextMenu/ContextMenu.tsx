import { CheckCircleIcon } from "@solar-icons/react/linear/check-circle";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactElement,
} from "react";
import { AreaMarker, type MarkerArea } from "../AreaMarker/AreaMarker";
import { Icon, type IconGlyph } from "../Icon/Icon";
import styles from "./ContextMenu.module.css";

export interface MenuAction {
  readonly kind: "action";
  readonly id: string;
  readonly label: string;
  readonly glyph?: IconGlyph;
  readonly marker?: MarkerArea;
  readonly hint?: string;
  readonly disabled?: boolean;
  readonly checked?: boolean;
  readonly tone?: "plain" | "danger";
}

export interface MenuSeparator {
  readonly kind: "separator";
  readonly id: string;
}

export type MenuEntry = MenuAction | MenuSeparator;

export interface MenuPoint {
  readonly x: number;
  readonly y: number;
}

export interface ContextMenuProps {
  label: string;
  position: MenuPoint;
  entries: readonly MenuEntry[];
  onChoose: (id: string) => void;
  onClose: () => void;
}

const ITEM = "[data-menu-item]:not(:disabled)";

export function menuPointWithin(
  wanted: MenuPoint,
  menu: { readonly width: number; readonly height: number },
  viewport: { readonly width: number; readonly height: number },
): MenuPoint {
  return {
    x: Math.max(0, Math.min(wanted.x, viewport.width - menu.width)),
    y: Math.max(0, Math.min(wanted.y, viewport.height - menu.height)),
  };
}

export function ContextMenu({
  label,
  position,
  entries,
  onChoose,
  onClose,
}: ContextMenuProps): ReactElement {
  const menu = useRef<HTMLDivElement>(null);
  const opener = useRef<Element | null>(null);
  const close = useRef(onClose);
  const [placed, setPlaced] = useState(position);

  useEffect(() => {
    close.current = onClose;
  }, [onClose]);

  useLayoutEffect(() => {
    const box = menu.current?.getBoundingClientRect();
    setPlaced(
      box === undefined
        ? position
        : menuPointWithin(position, box, {
            width: window.innerWidth,
            height: window.innerHeight,
          }),
    );
  }, [position]);

  useEffect(() => {
    opener.current = document.activeElement;
    menu.current?.querySelector<HTMLElement>(ITEM)?.focus();
    const closeOnOutsidePress = (event: PointerEvent): void => {
      if (
        event.target instanceof Node &&
        menu.current?.contains(event.target) !== true
      ) {
        close.current();
      }
    };
    const closeOnEscape = (event: globalThis.KeyboardEvent): void => {
      if (event.key === "Escape" && !event.defaultPrevented) {
        event.preventDefault();
        close.current();
      }
    };
    document.addEventListener("pointerdown", closeOnOutsidePress);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsidePress);
      document.removeEventListener("keydown", closeOnEscape);
      if (opener.current instanceof HTMLElement) {
        opener.current.focus();
      }
    };
  }, []);

  const moveFocus = (event: KeyboardEvent<HTMLDivElement>): void => {
    const items = [...event.currentTarget.querySelectorAll<HTMLElement>(ITEM)];
    const index = items.findIndex((item) => item === document.activeElement);
    const focusAt = (wanted: number): void => {
      event.preventDefault();
      items[(wanted + items.length) % items.length]?.focus();
    };
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      onClose();
    } else if (event.key === "ArrowDown") {
      focusAt(index + 1);
    } else if (event.key === "ArrowUp") {
      focusAt(index === -1 ? -1 : index - 1);
    } else if (event.key === "Home") {
      focusAt(0);
    } else if (event.key === "End") {
      focusAt(-1);
    } else if (event.key === "Tab") {
      event.preventDefault();
      onClose();
    }
  };

  return (
    <div
      ref={menu}
      className={styles["menu"]}
      role="menu"
      aria-label={label}
      style={{ left: placed.x, top: placed.y }}
      onKeyDown={moveFocus}
      onMouseDown={(event) => {
        event.preventDefault();
      }}
      onContextMenu={(event) => {
        event.preventDefault();
      }}
    >
      {entries.map((entry) =>
        entry.kind === "separator" ? (
          <div
            key={entry.id}
            className={styles["separator"]}
            role="separator"
          />
        ) : (
          <button
            key={entry.id}
            type="button"
            role={entry.checked === undefined ? "menuitem" : "menuitemcheckbox"}
            aria-checked={entry.checked}
            className={styles["item"]}
            data-menu-item="true"
            data-tone={entry.tone ?? "plain"}
            disabled={entry.disabled === true}
            onClick={() => {
              onClose();
              onChoose(entry.id);
            }}
          >
            <span className={styles["lead"]}>
              {entry.marker !== undefined && (
                <AreaMarker area={entry.marker} size="md" />
              )}
              {entry.checked === true ? (
                <Icon glyph={CheckCircleIcon} />
              ) : (
                entry.glyph !== undefined && <Icon glyph={entry.glyph} />
              )}
            </span>
            <span className={styles["label"]}>{entry.label}</span>
            {entry.hint !== undefined && (
              <span className={styles["hint"]}>{entry.hint}</span>
            )}
          </button>
        ),
      )}
    </div>
  );
}
