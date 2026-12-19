import { describe, expect, it } from "vitest";
import {
  CLASSIC_STYLE_ID,
  DEFAULT_STYLE_ID,
  defaultInterfaceStyle,
  interfaceStyleRegistry,
  interfaceStyleRegistryOf,
  STYLE_ID_MAX_LENGTH,
  type InterfaceStyleModule,
} from ".";

const styleFiles = import.meta.glob<InterfaceStyleModule>(
  ["./interface-styles/*.ts", "!./interface-styles/*.test.ts"],
  { eager: true },
);

const classic = { interfaceStyle: { id: "classic", label: "Classic" } };
const atlas = { interfaceStyle: { id: "atlas", label: "Atlas" } };

describe("the style registry", () => {
  it("holds one style per file of the styles folder", () => {
    expect(Object.keys(styleFiles)).toHaveLength(
      interfaceStyleRegistry.styles.length,
    );
  });

  it("registers Atlas, the default, first, then Classic, Source and Studio", () => {
    expect(
      interfaceStyleRegistry.styles.map((style) => [style.id, style.label]),
    ).toEqual([
      ["atlas", "Atlas"],
      ["classic", "Classic"],
      ["source", "Source"],
      ["studio", "Studio"],
    ]);
    expect(DEFAULT_STYLE_ID).toBe("atlas");
    expect(defaultInterfaceStyle.id).toBe("atlas");
  });

  it("keeps Classic as the reference style of every component", () => {
    expect(CLASSIC_STYLE_ID).toBe("classic");
    expect(interfaceStyleRegistry.find(CLASSIC_STYLE_ID)?.label).toBe(
      "Classic",
    );
  });

  it("falls back to Atlas for a missing or unknown choice", () => {
    expect(interfaceStyleRegistry.resolve(null).id).toBe("atlas");
    expect(interfaceStyleRegistry.resolve("unknown-style").id).toBe("atlas");
    expect(interfaceStyleRegistry.resolve("classic").id).toBe("classic");
    expect(interfaceStyleRegistry.resolve("source").id).toBe("source");
    expect(interfaceStyleRegistry.find("unknown-style")).toBeNull();
  });

  it("bases Studio on Atlas, and no other style on anything", () => {
    expect(
      interfaceStyleRegistry.styles.map(({ id, basedOn }) => [id, basedOn]),
    ).toEqual([
      ["atlas", undefined],
      ["classic", undefined],
      ["source", undefined],
      ["studio", "atlas"],
    ]);
  });

  it("refuses a style based on itself, on an unknown style or on a style that has a base", () => {
    const based = (id: string, basedOn: string): InterfaceStyleModule => ({
      interfaceStyle: { id, label: id, basedOn },
    });
    expect(() =>
      interfaceStyleRegistryOf({ atlas, own: based("own", "own") }),
    ).toThrow(/not another registered style/);
    expect(() =>
      interfaceStyleRegistryOf({ atlas, lost: based("lost", "missing") }),
    ).toThrow(/not another registered style/);
    expect(() =>
      interfaceStyleRegistryOf({
        atlas,
        first: based("first", "atlas"),
        second: based("second", "first"),
      }),
    ).toThrow(/itself based on another style/);
  });

  it("orders the default first and the others by their label", () => {
    const registry = interfaceStyleRegistryOf({
      "./interface-styles/zen.ts": {
        interfaceStyle: { id: "zen", label: "Zen" },
      },
      "./interface-styles/classic.ts": classic,
      "./interface-styles/bright.ts": {
        interfaceStyle: { id: "bright", label: "Bright" },
      },
      "./interface-styles/atlas.ts": atlas,
    });

    expect(registry.styles.map((style) => style.id)).toEqual([
      "atlas",
      "bright",
      "classic",
      "zen",
    ]);
  });

  it("refuses a file without a style, a malformed id, a duplicate and a missing default", () => {
    expect(() =>
      interfaceStyleRegistryOf({
        "./interface-styles/classic.ts": classic,
        "./interface-styles/empty.ts": {},
      }),
    ).toThrow(/must export an "interfaceStyle"/);
    expect(() =>
      interfaceStyleRegistryOf({
        "./interface-styles/classic.ts": classic,
        "./interface-styles/bad.ts": {
          interfaceStyle: { id: "Bad Style", label: "Bad" },
        },
      }),
    ).toThrow(/lower-case words joined by hyphens/);
    expect(() =>
      interfaceStyleRegistryOf({
        "./interface-styles/classic.ts": classic,
        "./interface-styles/long.ts": {
          interfaceStyle: {
            id: "a".repeat(STYLE_ID_MAX_LENGTH + 1),
            label: "Long",
          },
        },
      }),
    ).toThrow(/lower-case words joined by hyphens/);
    expect(() =>
      interfaceStyleRegistryOf({
        "./interface-styles/classic.ts": classic,
        "./interface-styles/again.ts": classic,
      }),
    ).toThrow(/Two style files define the style "classic"/);
    expect(() =>
      interfaceStyleRegistryOf({
        "./interface-styles/classic.ts": classic,
        "./interface-styles/source.ts": {
          interfaceStyle: { id: "source", label: "Source" },
        },
      }),
    ).toThrow(/No style file defines the style "atlas"/);
  });
});
