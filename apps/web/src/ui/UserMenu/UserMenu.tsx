import { CheckCircleIcon } from "@solar-icons/react/linear/check-circle";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactElement,
} from "react";
import { Icon } from "../Icon/Icon";
import { UserChip } from "../UserChip/UserChip";
import styles from "./UserMenu.module.css";

export interface UserMenuTheme {
  id: string;
  label: string;
}

export interface UserMenuProps {
  name: string;
  photoUrl?: string | null;
  themes: readonly UserMenuTheme[];
  themeId: string;
  onEditProfile: () => void;
  onOpenSettings: () => void;
  onChooseTheme: (themeId: string) => void;
}

const ITEM = '[role="menuitem"], [role="menuitemradio"]';

export function UserMenu({
  name,
  photoUrl = null,
  themes,
  themeId,
  onEditProfile,
  onOpenSettings,
  onChooseTheme,
}: UserMenuProps): ReactElement {
  const [open, setOpen] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const themeLabelId = useId();

  useEffect(() => {
    if (!open) {
      return undefined;
    }
    const menu = container.current;
    menu?.querySelector<HTMLElement>(ITEM)?.focus();
    const closeOnOutsidePress = (event: PointerEvent): void => {
      if (event.target instanceof Node && !menu?.contains(event.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", closeOnOutsidePress);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsidePress);
    };
  }, [open]);

  const close = (): void => {
    setOpen(false);
    trigger.current?.focus();
  };

  const run = (action: () => void): void => {
    close();
    action();
  };

  const moveFocus = (event: KeyboardEvent<HTMLDivElement>): void => {
    const items = [...event.currentTarget.querySelectorAll<HTMLElement>(ITEM)];
    const index = items.findIndex((item) => item === document.activeElement);
    if (event.key === "Escape") {
      event.stopPropagation();
      close();
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      items[(index + 1) % items.length]?.focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      items[(index - 1 + items.length) % items.length]?.focus();
    } else if (event.key === "Home") {
      event.preventDefault();
      items[0]?.focus();
    } else if (event.key === "End") {
      event.preventDefault();
      items.at(-1)?.focus();
    } else if (event.key === "Tab") {
      setOpen(false);
    }
  };

  return (
    <div ref={container} className={styles["menu"]}>
      <UserChip
        name={name}
        photoUrl={photoUrl}
        buttonRef={trigger}
        menu={{ expanded: open, menuId: open ? menuId : undefined }}
        onClick={() => {
          setOpen((shown) => !shown);
        }}
      />
      {open && (
        <div
          id={menuId}
          className={styles["list"]}
          role="menu"
          aria-label="Account"
          onKeyDown={moveFocus}
        >
          <button
            type="button"
            role="menuitem"
            className={styles["item"]}
            onClick={() => {
              run(onEditProfile);
            }}
          >
            Edit profile
          </button>
          <button
            type="button"
            role="menuitem"
            className={styles["item"]}
            onClick={() => {
              run(onOpenSettings);
            }}
          >
            Settings
          </button>
          <div className={styles["separator"]} role="separator" />
          <div role="group" aria-labelledby={themeLabelId}>
            <p id={themeLabelId} className={styles["groupLabel"]}>
              Theme
            </p>
            {themes.map((theme) => (
              <button
                key={theme.id}
                type="button"
                role="menuitemradio"
                aria-checked={theme.id === themeId}
                className={styles["item"]}
                onClick={() => {
                  run(() => {
                    if (theme.id !== themeId) {
                      onChooseTheme(theme.id);
                    }
                  });
                }}
              >
                <span className={styles["itemLabel"]}>{theme.label}</span>
                {theme.id === themeId && (
                  <span className={styles["check"]}>
                    <Icon glyph={CheckCircleIcon} size="sm" />
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
