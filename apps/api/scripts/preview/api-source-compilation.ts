import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { type Options, transformSync } from "@swc/core";

const TYPESCRIPT_EXTENSION = ".ts";
const DEPENDENCIES_FOLDER = "/node_modules/";

const COMPILE_OPTIONS: Options = {
  jsc: {
    parser: { syntax: "typescript", decorators: true },
    target: "es2022",
    keepClassNames: true,
    transform: { legacyDecorator: true, decoratorMetadata: true },
  },
  module: { type: "es6" },
  sourceMaps: "inline",
};

export function isOwnTypeScript(url: string): boolean {
  return (
    url.startsWith("file:") &&
    url.endsWith(TYPESCRIPT_EXTENSION) &&
    !url.includes(DEPENDENCIES_FOLDER)
  );
}

export function compiledTypeScript(source: string, filename: string): string {
  return transformSync(source, { ...COMPILE_OPTIONS, filename }).code;
}

export function compiledSource(url: string): string {
  const filename = fileURLToPath(url);
  return compiledTypeScript(readFileSync(filename, "utf8"), filename);
}
