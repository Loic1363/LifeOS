import { useState, type ReactElement } from "react";
import styles from "./Cover.module.css";

export type CoverSize = "sm" | "md" | "lg";

export interface CoverProps {
  title: string;
  src: string | null;
  size?: CoverSize;
}

export function Cover({ title, src, size = "lg" }: CoverProps): ReactElement {
  const [failedSource, setFailedSource] = useState<string | null>(null);
  const showsImage = src !== null && src !== failedSource;
  return (
    <span
      className={styles["cover"]}
      data-size={size}
      data-state={showsImage ? "image" : "placeholder"}
    >
      {showsImage ? (
        <img
          className={styles["image"]}
          src={src}
          alt={`Cover of ${title}`}
          loading="lazy"
          onError={() => {
            setFailedSource(src);
          }}
        />
      ) : (
        <span
          className={styles["placeholder"]}
          role="img"
          aria-label={`No cover for ${title}`}
        >
          <span className={styles["placeholderTitle"]} aria-hidden="true">
            {title}
          </span>
        </span>
      )}
    </span>
  );
}
