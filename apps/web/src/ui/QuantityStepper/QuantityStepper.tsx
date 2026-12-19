import { AddIcon } from "@solar-icons/react/linear/add";
import { MinusIcon } from "@solar-icons/react/linear/minus";
import type { KeyboardEvent, ReactElement, ReactNode } from "react";
import type { AreaName } from "../../style";
import { Icon } from "../Icon/Icon";
import styles from "./QuantityStepper.module.css";
import { useWording } from "../wording/WordingProvider";

export interface QuantityStepperProps {
  label: string;
  quantity: number;
  canDecrease?: boolean;
  canIncrease?: boolean;
  onDecrease: () => void;
  onIncrease: () => void;
}

export function QuantityStepper({
  label,
  quantity,
  canDecrease = quantity > 0,
  canIncrease = true,
  onDecrease,
  onIncrease,
}: QuantityStepperProps): ReactElement {
  const words = useWording().messages.entry.drinks;
  return (
    <span className={styles["stepper"]}>
      <button
        type="button"
        className={styles["step"]}
        aria-label={words.removeOne(label)}
        disabled={!canDecrease}
        onClick={onDecrease}
      >
        <Icon glyph={MinusIcon} />
      </button>
      <output
        className={styles["quantity"]}
        aria-label={words.quantity(label)}
        data-empty={quantity === 0}
      >
        {quantity}
      </output>
      <button
        type="button"
        className={styles["step"]}
        aria-label={words.addOne(label)}
        disabled={!canIncrease}
        onClick={onIncrease}
      >
        <Icon glyph={AddIcon} />
      </button>
    </span>
  );
}

export type CounterDensity = "main" | "sub" | "tile";

export interface CounterRowProps extends QuantityStepperProps {
  name?: string;
  detail?: string;
  density?: CounterDensity;
  highlight?: AreaName;
  aside?: ReactNode;
  extra?: ReactNode;
  children?: ReactNode;
}

const TEXT_ENTRY_TAGS = new Set(["INPUT", "TEXTAREA"]);

function isTextEntry(target: EventTarget): boolean {
  return target instanceof HTMLElement && TEXT_ENTRY_TAGS.has(target.tagName);
}

export function CounterRow({
  name,
  detail,
  density = "main",
  highlight,
  aside,
  extra,
  children,
  ...stepper
}: CounterRowProps): ReactElement {
  const canDecrease = stepper.canDecrease ?? stepper.quantity > 0;
  const canIncrease = stepper.canIncrease ?? true;

  const stepWithKeys = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (isTextEntry(event.target)) {
      return;
    }
    if (event.key === "+" || event.key === "-") {
      event.stopPropagation();
    }
    if (event.key === "+" && canIncrease) {
      event.preventDefault();
      stepper.onIncrease();
    } else if (event.key === "-" && canDecrease) {
      event.preventDefault();
      stepper.onDecrease();
    }
  };

  return (
    <div
      className={styles["row"]}
      role="group"
      aria-label={stepper.label}
      data-density={density}
      data-highlight={highlight}
      onKeyDown={stepWithKeys}
    >
      <div className={styles["main"]}>
        <span className={styles["name"]}>
          {name ?? stepper.label}
          {detail !== undefined && (
            <span className={styles["detail"]}>{detail}</span>
          )}
        </span>
        <span className={styles["controls"]}>
          {aside}
          <QuantityStepper {...stepper} />
        </span>
      </div>
      {children !== undefined && (
        <div className={styles["options"]}>{children}</div>
      )}
      {extra !== undefined && <div className={styles["extra"]}>{extra}</div>}
    </div>
  );
}
