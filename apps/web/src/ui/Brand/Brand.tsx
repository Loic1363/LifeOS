import { HeartPulseIcon } from "@solar-icons/react/bold/heart-pulse";
import type { MouseEvent, ReactElement } from "react";
import { Icon } from "../Icon/Icon";
import styles from "./Brand.module.css";

export interface BrandProps {
  name: string;
  href?: string;
  onClick?: (event: MouseEvent<HTMLElement>) => void;
}

export function Brand({ name, href, onClick }: BrandProps): ReactElement {
  const content = (
    <>
      <span className={styles["mark"]} aria-hidden="true">
        <Icon glyph={HeartPulseIcon} size="sm" />
      </span>
      <span className={styles["name"]}>{name}</span>
    </>
  );
  return href === undefined ? (
    <span className={styles["brand"]}>{content}</span>
  ) : (
    <a className={styles["brand"]} href={href} onClick={onClick}>
      {content}
    </a>
  );
}
