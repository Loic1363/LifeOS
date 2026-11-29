import { MenuDotsIcon } from "@solar-icons/react/linear/menu-dots";
import { useRef, useState, type ReactElement } from "react";
import {
  ContextMenu,
  type MenuEntry,
  type MenuPoint,
} from "../ContextMenu/ContextMenu";
import { Icon } from "../Icon/Icon";
import buttonStyles from "../IconButton/IconButton.module.css";
import { useTheme } from "../theme/ThemeProvider";

export interface MoreMenuProps {
  label: string;
  entries: readonly MenuEntry[];
  onChoose: (id: string) => void;
}

export function menuPointUnder(
  button: { readonly right: number; readonly bottom: number },
  menuWidth: number,
): MenuPoint {
  return { x: button.right - menuWidth, y: button.bottom };
}

export function MoreMenu({
  label,
  entries,
  onChoose,
}: MoreMenuProps): ReactElement {
  const trigger = useRef<HTMLButtonElement>(null);
  const [anchor, setAnchor] = useState<MenuPoint | null>(null);
  const menuWidth = useTheme().scale.sizesPx.fileMenu;

  const toggle = (): void => {
    const box = trigger.current?.getBoundingClientRect();
    setAnchor(
      anchor !== null || box === undefined
        ? null
        : menuPointUnder(box, menuWidth),
    );
  };

  return (
    <>
      <button
        ref={trigger}
        type="button"
        className={buttonStyles["button"]}
        aria-label={label}
        title={label}
        aria-haspopup="menu"
        aria-expanded={anchor !== null}
        onPointerDown={(event) => {
          if (anchor !== null) {
            event.stopPropagation();
          }
        }}
        onClick={toggle}
      >
        <Icon glyph={MenuDotsIcon} />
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
