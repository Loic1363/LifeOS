import { describe, expect, it } from "vitest";
import {
  compiledTypeScript,
  isOwnTypeScript,
} from "./api-source-compilation.ts";

describe("the compilation of API sources for the preview scripts", () => {
  it("takes the TypeScript files of the repository only", () => {
    expect(isOwnTypeScript("file:///c:/repo/apps/api/src/main.ts")).toBe(true);
    expect(
      isOwnTypeScript("file:///c:/repo/node_modules/some-package/index.ts"),
    ).toBe(false);
    expect(isOwnTypeScript("file:///c:/repo/apps/api/src/main.js")).toBe(false);
    expect(isOwnTypeScript("node:fs")).toBe(false);
  });

  it("compiles what type stripping refuses: parameter properties and decorators", async () => {
    const code = compiledTypeScript(
      [
        "function tagged(target: unknown): void { void target; }",
        "@tagged",
        "export class Store { constructor(private readonly name: string) {} label(): string { return this.name; } }",
      ].join("\n"),
      "store.ts",
    );
    const module = (await import(
      `data:text/javascript,${encodeURIComponent(code)}`
    )) as { Store: new (name: string) => { label(): string } };
    expect(new module.Store("demo").label()).toBe("demo");
  });
});
