import { useEffect, useMemo, useState } from "react";
import type { ArtworkSources } from "./canvas";
import type { ArtworkSizes } from "./plan";

type SettledImages = ReadonlyMap<string, HTMLImageElement | null>;

const URL_SEPARATOR = "\n";
const NOTHING_SETTLED: SettledImages = new Map<
  string,
  HTMLImageElement | null
>();

export interface ArtworkImages {
  readonly sizes: ArtworkSizes;
  readonly sources: ArtworkSources;
}

export function useArtworkImages(urls: readonly string[]): ArtworkImages {
  const [settled, setSettled] = useState(NOTHING_SETTLED);
  const wanted = urls.join(URL_SEPARATOR);

  useEffect(() => {
    let current = true;
    const settle = (url: string, image: HTMLImageElement | null): void => {
      if (current) {
        setSettled((previous) => new Map(previous).set(url, image));
      }
    };
    for (const url of wanted === "" ? [] : wanted.split(URL_SEPARATOR)) {
      const image = new Image();
      image.onload = () => {
        settle(url, image);
      };
      image.onerror = () => {
        settle(url, null);
      };
      image.src = url;
    }
    return () => {
      current = false;
    };
  }, [wanted]);

  return useMemo(
    () => ({
      sizes: new Map(
        [...settled].map(([url, image]) => [
          url,
          image === null
            ? null
            : { width: image.naturalWidth, height: image.naturalHeight },
        ]),
      ),
      sources: new Map(
        [...settled].flatMap(([url, image]) =>
          image === null ? [] : [[url, image] as const],
        ),
      ),
    }),
    [settled],
  );
}
