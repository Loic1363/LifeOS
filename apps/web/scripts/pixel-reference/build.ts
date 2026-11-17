import { writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { REFERENCE_PATH, referenceFile } from "./outputs.ts";
import { loadExplorationTools } from "./tools.ts";

const WEB_APP_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

const content = referenceFile(await loadExplorationTools());
writeFileSync(resolve(WEB_APP_ROOT, REFERENCE_PATH), content);
console.log(`wrote ${REFERENCE_PATH} (${String(content.length)} bytes)`);
