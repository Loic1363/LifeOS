import { useId, type ReactElement, type Ref } from "react";
import { Icon, type IconGlyph } from "../Icon/Icon";
import styles from "./StudioButton.module.css";

export interface StudioButtonProps {
  glyph: IconGlyph;
  label: string;
  labelled?: boolean;
  disabled?: boolean;
  unavailable?: string | undefined;
  expanded?: boolean | undefined;
  ref?: Ref<HTMLButtonElement> | undefined;
  onClick: () => void;
}

export function StudioButton({
  glyph,
  label,
  labelled = false,
  disabled = false,
  unavailable,
  expanded,
  ref,
  onClick,
}: StudioButtonProps): ReactElement {
  const reasonId = useId();
  const blocked = unavailable !== undefined;
  return (
    <button
      ref={ref}
      type="button"
      className={styles["button"]}
      data-labelled={labelled}
      aria-label={label}
      aria-expanded={expanded}
      aria-describedby={blocked ? reasonId : undefined}
      aria-disabled={blocked ? true : undefined}
      title={unavailable ?? label}
      disabled={disabled}
      onClick={blocked ? undefined : onClick}
    >
      <Icon glyph={glyph} />
      {labelled && <span className={styles["label"]}>{label}</span>}
      {blocked && (
        <span id={reasonId} hidden>
          {unavailable}
        </span>
      )}
    </button>
  );
}
