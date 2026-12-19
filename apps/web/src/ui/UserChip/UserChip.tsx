import { AltArrowDownIcon } from "@solar-icons/react/linear/alt-arrow-down";
import type { ReactElement, Ref } from "react";
import { Icon } from "../Icon/Icon";
import styles from "./UserChip.module.css";
import { useWording } from "../wording/WordingProvider";

export interface UserChipMenu {
  expanded: boolean;
  menuId: string | undefined;
}

export interface UserChipProps {
  name: string;
  photoUrl?: string | null;
  menu?: UserChipMenu;
  buttonRef?: Ref<HTMLButtonElement>;
  onClick?: () => void;
}

export function UserChip({
  name,
  photoUrl = null,
  menu,
  buttonRef,
  onClick,
}: UserChipProps): ReactElement {
  const { accountOf } = useWording().messages.frame.account;
  const initial = name.trim().charAt(0).toUpperCase();
  return (
    <button
      ref={buttonRef}
      type="button"
      className={styles["chip"]}
      aria-label={accountOf(name)}
      {...(menu === undefined
        ? {}
        : {
            "aria-haspopup": "menu" as const,
            "aria-expanded": menu.expanded,
            "aria-controls": menu.menuId,
          })}
      onClick={onClick}
    >
      {photoUrl === null ? (
        <span className={styles["avatar"]} aria-hidden="true">
          {initial}
        </span>
      ) : (
        <img className={styles["photo"]} src={photoUrl} alt="" />
      )}
      <span className={styles["name"]}>{name}</span>
      <span className={styles["chevron"]}>
        <Icon glyph={AltArrowDownIcon} size="sm" />
      </span>
    </button>
  );
}
