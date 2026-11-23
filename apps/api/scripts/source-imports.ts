import { registerHooks } from "node:module";

const COMPILED_EXTENSION = ".js";
const SOURCE_EXTENSION = ".ts";

function isRelative(specifier: string): boolean {
  return specifier.startsWith("./") || specifier.startsWith("../");
}

registerHooks({
  resolve(specifier, context, nextResolve) {
    try {
      return nextResolve(specifier, context);
    } catch (error) {
      if (isRelative(specifier) && specifier.endsWith(COMPILED_EXTENSION)) {
        return nextResolve(
          `${specifier.slice(0, -COMPILED_EXTENSION.length)}${SOURCE_EXTENSION}`,
          context,
        );
      }
      throw error;
    }
  },
});
