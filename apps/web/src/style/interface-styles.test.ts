import { describe, expect, it } from "vitest";
import {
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

describe("the style registry", () => {
  it("holds one style per file of the styles folder", () => {
    expect(Object.keys(styleFiles)).toHaveLength(
      interfaceStyleRegistry.styles.length,
    );
  });

  it("registers Classic, the default, first, then Atlas and Source", () => {
    expect(
      interfaceStyleRegistry.styles.map((style) => [style.id, style.label]),
    ).toEqual([
      ["classic", "Classic"],
      ["atlas", "Atlas"],
      ["source", "Source"],
    ]);
    expect(DEFAULT_STYLE_ID).toBe("classic");
    expect(defaultInterfaceStyle.id).toBe("classic");
  });

  it("falls back to Classic for a missing or unknown choice", () => {
    expect(interfaceStyleRegistry.resolve(null).id).toBe("classic");
    expect(interfaceStyleRegistry.resolve("studio").id).toBe("classic");
    expect(interfaceStyleRegistry.resolve("source").id).toBe("source");
    expect(interfaceStyleRegistry.find("studio")).toBeNull();
  });

  it("orders Classic first and the others by their label", () => {
    const registry = interfaceStyleRegistryOf({
      "./interface-styles/zen.ts": {
        interfaceStyle: { id: "zen", label: "Zen" },
      },
      "./interface-styles/atlas.ts": {
        interfaceStyle: { id: "atlas", label: "Atlas" },
      },
      "./interface-styles/classic.ts": classic,
    });

    expect(registry.styles.map((style) => style.id)).toEqual([
      "classic",
      "atlas",
      "zen",
    ]);
  });

  it("refuses a file without a style, a malformed id, a duplicate and a missing Classic", () => {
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
        "./interface-styles/source.ts": {
          interfaceStyle: { id: "source", label: "Source" },
        },
      }),
    ).toThrow(/No style file defines the style "classic"/);
  });
});
