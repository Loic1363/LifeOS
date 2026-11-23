import { AltArrowRightIcon } from "@solar-icons/react/linear/alt-arrow-right";
import type { MouseEvent, ReactElement } from "react";
import { Icon } from "../Icon/Icon";
import styles from "./Breadcrumb.module.css";

export interface BreadcrumbItem {
  label: string;
  href: string;
}

export interface BreadcrumbProps {
  label: string;
  items: readonly BreadcrumbItem[];
  size?: BreadcrumbSize;
  onFollow: (item: BreadcrumbItem, index: number) => void;
}

export type BreadcrumbSize = "lg" | "md";

function isPlainClick(event: MouseEvent<HTMLElement>): boolean {
  return (
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  );
}

export function Breadcrumb({
  label,
  items,
  size = "lg",
  onFollow,
}: BreadcrumbProps): ReactElement {
  const last = items.length - 1;
  return (
    <nav className={styles["breadcrumb"]} aria-label={label} data-size={size}>
      <ol className={styles["trail"]}>
        {items.map((item, index) => (
          <li key={item.href} className={styles["step"]}>
            {index > 0 && (
              <span className={styles["separator"]}>
                <Icon glyph={AltArrowRightIcon} size="sm" />
              </span>
            )}
            {index === last ? (
              <span className={styles["current"]} aria-current="page">
                {item.label}
              </span>
            ) : (
              <a
                className={styles["link"]}
                href={item.href}
                onClick={(event) => {
                  if (isPlainClick(event)) {
                    event.preventDefault();
                    onFollow(item, index);
                  }
                }}
              >
                {item.label}
              </a>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
