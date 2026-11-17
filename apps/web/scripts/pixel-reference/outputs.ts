import { caseKey, referenceCases } from "./cases.ts";
import { digestOf } from "./digest.ts";
import { type ExplorationTools, toolRows } from "./tools.ts";

export const REFERENCE_PATH = "scripts/pixel-reference/reference-digests.json";

export type ReferenceDigests = Readonly<Record<string, string>>;

export function referenceDigests(tools: ExplorationTools): ReferenceDigests {
  return Object.fromEntries(
    referenceCases().map((reference) => [
      caseKey(reference),
      digestOf(toolRows(tools, reference)),
    ]),
  );
}

export function referenceFile(tools: ExplorationTools): string {
  return `${JSON.stringify(referenceDigests(tools), null, 2)}\n`;
}
