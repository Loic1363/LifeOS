import { PlayIcon } from "@solar-icons/react/linear/play";
import { useState, type ReactElement } from "react";
import { Icon } from "../Icon/Icon";
import styles from "./VideoThumbnail.module.css";

export type VideoThumbnailSize = "sm" | "md" | "lg";

export interface VideoThumbnailProps {
  title: string;
  src: string | null;
  size?: VideoThumbnailSize;
}

export const STAND_IN_IMAGE_MAX_WIDTH = 120;

const SMALLEST_REAL_FILE = "/default.jpg";

export function isStandInImage(
  image: Pick<HTMLImageElement, "naturalWidth">,
  src: string,
): boolean {
  return (
    image.naturalWidth > 0 &&
    image.naturalWidth <= STAND_IN_IMAGE_MAX_WIDTH &&
    !src.endsWith(SMALLEST_REAL_FILE)
  );
}

export function VideoThumbnail({
  title,
  src,
  size = "md",
}: VideoThumbnailProps): ReactElement {
  const [missingSource, setMissingSource] = useState<string | null>(null);
  const showsImage = src !== null && src !== missingSource;
  return (
    <span
      className={styles["thumbnail"]}
      data-size={size}
      data-state={showsImage ? "image" : "placeholder"}
    >
      {showsImage ? (
        <img
          className={styles["image"]}
          src={src}
          alt={`Thumbnail of ${title}`}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => {
            setMissingSource(src);
          }}
          onLoad={(event) => {
            if (isStandInImage(event.currentTarget, src)) {
              setMissingSource(src);
            }
          }}
        />
      ) : (
        <span
          className={styles["placeholder"]}
          role="img"
          aria-label={`No thumbnail for ${title}`}
        >
          <Icon glyph={PlayIcon} />
        </span>
      )}
    </span>
  );
}
