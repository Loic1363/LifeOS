import { useMemo } from "react";
import { useTheme } from "../theme/ThemeProvider";
import type { PixelArtwork } from "./artwork";
import { themedArtwork } from "./themed-artwork";

export function useThemedArtwork(artwork: PixelArtwork): PixelArtwork {
  const { id } = useTheme();
  return useMemo(() => themedArtwork(artwork, id), [artwork, id]);
}
