import { AltArrowDownIcon } from "@solar-icons/react/linear/alt-arrow-down";
import { useRef, useState, type ReactElement, type ReactNode } from "react";
import {
  ContextMenu,
  type MenuEntry,
  type MenuPoint,
} from "../ContextMenu/ContextMenu";
import { Icon, type IconGlyph } from "../Icon/Icon";
import styles from "./Toolbar.module.css";

export interface ToolbarProps {
  label: string;
  children: ReactNode;
}

export function Toolbar({ label, children }: ToolbarProps): ReactElement {
  return (
    <div className={styles["toolbar"]} role="toolbar" aria-label={label}>
      {children}
    </div>
  );
}

export interface ToolbarButtonProps {
  glyph: IconGlyph;
  label: string;
  showLabel?: boolean;
  disabled?: boolean;
  pressed?: boolean;
  tone?: "plain" | "danger";
  onClick: () => void;
}

export function ToolbarButton({
  glyph,
  label,
  showLabel = false,
  disabled = false,
  pressed,
  tone = "plain",
  onClick,
}: ToolbarButtonProps): ReactElement {
  return (
    <button
      type="button"
      className={styles["button"]}
      data-tone={tone}
      data-labelled={showLabel}
      aria-label={showLabel ? undefined : label}
      aria-pressed={pressed}
      title={showLabel ? undefined : label}
      disabled={disabled}
      onClick={onClick}
    >
      <Icon glyph={glyph} />
      {showLabel && <span className={styles["text"]}>{label}</span>}
    </button>
  );
}

export interface ToolbarMenuProps {
  glyph: IconGlyph;
  label: string;
  entries: readonly MenuEntry[];
  disabled?: boolean;
  onChoose: (id: string) => void;
}

export function ToolbarMenu({
  glyph,
  label,
  entries,
  disabled = false,
  onChoose,
}: ToolbarMenuProps): ReactElement {
  const trigger = useRef<HTMLButtonElement>(null);
  const [anchor, setAnchor] = useState<MenuPoint | null>(null);

  const toggle = (): void => {
    const box = trigger.current?.getBoundingClientRect();
    setAnchor(
      anchor !== null || box === undefined
        ? null
        : { x: box.left, y: box.bottom },
    );
  };

  return (
    <>
      <button
        ref={trigger}
        type="button"
        className={styles["button"]}
        data-tone="plain"
        data-labelled="true"
        aria-haspopup="menu"
        aria-expanded={anchor !== null}
        disabled={disabled}
        onPointerDown={(event) => {
          if (anchor !== null) {
            event.stopPropagation();
          }
        }}
        onClick={toggle}
      >
        <Icon glyph={glyph} />
        <span className={styles["text"]}>{label}</span>
        <span className={styles["chevron"]}>
          <Icon glyph={AltArrowDownIcon} size="sm" />
        </span>
      </button>
      {anchor !== null && (
        <ContextMenu
          label={label}
          position={anchor}
          entries={entries}
          onChoose={onChoose}
          onClose={() => {
            setAnchor(null);
          }}
        />
      )}
    </>
  );
}

export function ToolbarSeparator(): ReactElement {
  return <span className={styles["separator"]} role="separator" />;
}

export function ToolbarSpacer(): ReactElement {
  return <span className={styles["spacer"]} aria-hidden="true" />;
}
