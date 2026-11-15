import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { generatedFiles } from "./outputs.ts";

const WEB_APP_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

for (const file of generatedFiles()) {
  const target = resolve(WEB_APP_ROOT, file.path);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, file.content);
  console.log(`wrote ${file.path} (${String(file.content.length)} bytes)`);
}
