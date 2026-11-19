import { describe, expect, it } from "vitest";
import { NO_ARTWORK, artworkUrl } from "./artwork";
import { themedArtwork } from "./themed-artwork";

const files = (entries: Record<string, string>): Map<string, string> =>
  new Map(Object.entries(entries));

describe("themedArtwork", () => {
  it("returns the shared files untouched when no theme folder exists", () => {
    const shared = files({
      "character/stage-4.png": "/shared/stage-4",
      "chest/coin.svg": "/shared/coin",
    });

    expect(themedArtwork(shared, "default-dark")).toBe(shared);
    expect(themedArtwork(NO_ARTWORK, "default")).toBe(NO_ARTWORK);
  });

  it("looks a file up in the folder of the theme first, then in the shared folder", () => {
    const artwork = themedArtwork(
      files({
        "character/stage-4.png": "/shared/stage-4",
        "badges/frames/running-gold.png": "/shared/running-gold",
        "default-dark/character/stage-4.png": "/dark/stage-4",
      }),
      "default-dark",
    );

    expect(artworkUrl(artwork, "character/stage-4")).toBe("/dark/stage-4");
    expect(artworkUrl(artwork, "badges/frames/running-gold")).toBe(
      "/shared/running-gold",
    );
    expect(artworkUrl(artwork, "chest/chest")).toBeNull();
  });

  it("prefers a file of the theme whatever its format, over a shared PNG", () => {
    const artwork = themedArtwork(
      files({
        "chest/coin.png": "/shared/coin-png",
        "chest/coin.svg": "/shared/coin-svg",
        "default-dark/chest/coin.svg": "/dark/coin-svg",
      }),
      "default-dark",
    );

    expect(artworkUrl(artwork, "chest/coin")).toBe("/dark/coin-svg");
    expect([...artwork.keys()]).toEqual(["chest/coin.svg"]);
  });

  it("keeps the PNG before the SVG inside the folder of the theme", () => {
    const artwork = themedArtwork(
      files({
        "default-dark/scenes/stage-2.svg": "/dark/scene-svg",
        "default-dark/scenes/stage-2.png": "/dark/scene-png",
      }),
      "default-dark",
    );

    expect(artworkUrl(artwork, "scenes/stage-2")).toBe("/dark/scene-png");
  });

  it("leaves the folders of the other themes out", () => {
    const all = files({
      "character/stage-1.png": "/shared/stage-1",
      "default-dark/character/stage-1.png": "/dark/stage-1",
      "pixel-art/character/stage-1.png": "/pixel/stage-1",
    });

    expect(artworkUrl(themedArtwork(all, "default"), "character/stage-1")).toBe(
      "/shared/stage-1",
    );
    expect([...themedArtwork(all, "default").keys()]).toEqual([
      "character/stage-1.png",
    ]);
    expect(
      artworkUrl(themedArtwork(all, "pixel-art"), "character/stage-1"),
    ).toBe("/pixel/stage-1");
  });
});
