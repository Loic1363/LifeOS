import { registerHooks } from "node:module";
import { compiledSource, isOwnTypeScript } from "./api-source-compilation.ts";

registerHooks({
  load(url, context, nextLoad) {
    if (!isOwnTypeScript(url)) {
      return nextLoad(url, context);
    }
    return {
      format: "module",
      source: compiledSource(url),
      shortCircuit: true,
    };
  },
});
