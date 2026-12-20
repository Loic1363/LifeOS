import type { ReactElement, Ref } from "react";
import { Icon, type IconGlyph } from "../Icon/Icon";
import styles from "./StudioButton.module.css";

export interface StudioButtonProps {
  glyph: IconGlyph;
  label: string;
  labelled?: boolean;
  disabled?: boolean;
  expanded?: boolean | undefined;
  ref?: Ref<HTMLButtonElement> | undefined;
  onClick: () => void;
}

export function StudioButton({
  glyph,
  label,
  labelled = false,
  disabled = false,
  expanded,
  ref,
  onClick,
}: StudioButtonProps): ReactElement {
  return (
    <button
      ref={ref}
      type="button"
      className={styles["button"]}
      data-labelled={labelled}
      aria-label={label}
      aria-expanded={expanded}
      title={label}
      disabled={disabled}
      onClick={onClick}
    >
      <Icon glyph={glyph} />
      {labelled && <span className={styles["label"]}>{label}</span>}
    </button>
  );
}
