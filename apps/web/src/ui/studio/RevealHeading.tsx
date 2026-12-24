import {
  useEffect,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import { InfoTip } from "./InfoTip";
import styles from "./RevealHeading.module.css";

export interface RevealedFigure {
  readonly key: string;
  readonly label: string;
  readonly value: string;
  readonly note?: string | undefined;
}

export interface RevealedHeader {
  readonly figures: readonly RevealedFigure[];
  readonly spoken: readonly string[];
  readonly infoLabel: string;
  readonly info: ReactNode;
}

export interface RevealHeadingProps extends RevealedHeader {
  title: string;
  titleId: string;
  level: "h2" | "h3";
}

export function RevealHeading({
  title,
  titleId,
  level,
  figures,
  spoken,
  infoLabel,
  info,
}: RevealHeadingProps): ReactElement {
  const Title = level;
  const heading = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const onTap = (event: PointerEvent): void => {
      if (event.pointerType !== "touch") {
        return;
      }
      const target = event.target instanceof Element ? event.target : null;
      const inside =
        target !== null && heading.current?.contains(target) === true;
      const onInfo = target?.closest('[data-part="info-tip"]') != null;
      if (inside && !onInfo) {
        setShown((before) => !before);
      } else if (!inside) {
        setShown(false);
      }
    };
    window.addEventListener("pointerup", onTap);
    return () => {
      window.removeEventListener("pointerup", onTap);
    };
  }, []);

  return (
    <div
      ref={heading}
      className={styles["heading"]}
      data-part="reveal-heading"
      data-shown={shown}
    >
      <Title id={titleId} className={styles["title"]}>
        {title}
      </Title>
      <InfoTip label={infoLabel}>{info}</InfoTip>
      <span
        className={styles["figures"]}
        aria-hidden="true"
        data-part="revealed-figures"
      >
        {figures.map(({ key, label, value, note }) => (
          <span key={key} className={styles["figure"]} data-part="revealed">
            <span className={styles["label"]}>{label}</span>
            <span className={styles["value"]}>{value}</span>
            {note !== undefined && (
              <span className={styles["label"]}>{note}</span>
            )}
          </span>
        ))}
      </span>
      <span className={styles["spoken"]}>{spoken.join(". ")}</span>
    </div>
  );
}
