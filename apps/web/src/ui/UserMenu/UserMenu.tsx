import { AltArrowLeftIcon } from "@solar-icons/react/linear/alt-arrow-left";
import { AltArrowRightIcon } from "@solar-icons/react/linear/alt-arrow-right";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactElement,
} from "react";
import { ChoiceCards, type ChoiceCardOption } from "../ChoiceCards/ChoiceCards";
import { Icon } from "../Icon/Icon";
import { UserChip } from "../UserChip/UserChip";
import styles from "./UserMenu.module.css";
import { useWording } from "../wording/WordingProvider";

export interface UserMenuChooser {
  key: string;
  label: string;
  options: readonly ChoiceCardOption[];
  value: string;
  onChoose: (id: string) => void;
}

export interface UserMenuProps {
  name: string;
  photoUrl?: string | null;
  choosers: readonly UserMenuChooser[];
  onEditProfile: () => void;
  onOpenSettings: () => void;
}

const ITEM = '[role="menuitem"]';

type MenuView =
  | { readonly kind: "menu"; readonly focus: string | null }
  | {
      readonly kind: "chooser";
      readonly key: string;
    };

const CLOSED_MENU: MenuView = { kind: "menu", focus: null };

function chosenLabel(chooser: UserMenuChooser): string {
  return (
    chooser.options.find((option) => option.id === chooser.value)?.label ??
    chooser.value
  );
}

export function UserMenu({
  name,
  photoUrl = null,
  choosers,
  onEditProfile,
  onOpenSettings,
}: UserMenuProps): ReactElement {
  const words = useWording().messages.frame.account;
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<MenuView>(CLOSED_MENU);
  const container = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const checked = useRef<HTMLInputElement>(null);
  const menuId = useId();
  const chooserLabelId = useId();
  const chooser =
    view.kind === "chooser"
      ? (choosers.find((candidate) => candidate.key === view.key) ?? null)
      : null;

  useEffect(() => {
    if (!open) {
      return undefined;
    }
    const menu = container.current;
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

  useEffect(() => {
    if (!open) {
      return;
    }
    if (view.kind === "chooser") {
      checked.current?.focus();
      return;
    }
    const items = [
      ...(container.current?.querySelectorAll<HTMLElement>(ITEM) ?? []),
    ];
    const target =
      items.find((item) => item.dataset["chooser"] === view.focus) ?? items[0];
    target?.focus();
  }, [open, view]);

  const close = (): void => {
    setOpen(false);
    setView(CLOSED_MENU);
    trigger.current?.focus();
  };

  const run = (action: () => void): void => {
    close();
    action();
  };

  const backToMenu = (key: string): void => {
    setView({ kind: "menu", focus: key });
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
      setView(CLOSED_MENU);
    }
  };

  const leaveChooser = (
    event: KeyboardEvent<HTMLDivElement>,
    key: string,
  ): void => {
    if (event.key === "Escape") {
      event.stopPropagation();
      backToMenu(key);
    } else if (event.key === "Tab") {
      setOpen(false);
      setView(CLOSED_MENU);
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
          setView(CLOSED_MENU);
          setOpen((shown) => !shown);
        }}
      />
      {open && chooser === null && (
        <div
          id={menuId}
          className={styles["list"]}
          role="menu"
          aria-label={words.menu}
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
            {words.editProfile}
          </button>
          <button
            type="button"
            role="menuitem"
            className={styles["item"]}
            onClick={() => {
              run(onOpenSettings);
            }}
          >
            {words.settings}
          </button>
          <div className={styles["separator"]} role="separator" />
          {choosers.map((option) => (
            <button
              key={option.key}
              type="button"
              role="menuitem"
              aria-haspopup="true"
              aria-label={words.choice(option.label, chosenLabel(option))}
              data-chooser={option.key}
              className={styles["item"]}
              onClick={() => {
                setView({ kind: "chooser", key: option.key });
              }}
            >
              <span className={styles["itemLabel"]}>{option.label}</span>
              <span className={styles["itemValue"]}>{chosenLabel(option)}</span>
              <Icon glyph={AltArrowRightIcon} size="sm" />
            </button>
          ))}
        </div>
      )}
      {open && chooser !== null && (
        <div
          id={menuId}
          className={styles["chooser"]}
          role="group"
          aria-labelledby={chooserLabelId}
          onKeyDown={(event) => {
            leaveChooser(event, chooser.key);
          }}
        >
          <button
            type="button"
            className={styles["back"]}
            aria-label={words.backFrom(chooser.label)}
            onClick={() => {
              backToMenu(chooser.key);
            }}
          >
            <Icon glyph={AltArrowLeftIcon} size="sm" />
            <span id={chooserLabelId}>{chooser.label}</span>
          </button>
          <ChoiceCards
            label={chooser.label}
            options={chooser.options}
            value={chooser.value}
            size="compact"
            checkedRef={checked}
            onChoose={chooser.onChoose}
          />
        </div>
      )}
    </div>
  );
}
