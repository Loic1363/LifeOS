import type { NameCase } from "./relative-path.js";

const LETTER = /\p{L}/gu;

export function swappedCase(name: string): string {
  return name.replace(LETTER, (letter) => {
    const lower = letter.toLowerCase();
    return letter === lower ? letter.toUpperCase() : lower;
  });
}

export interface CaseProbe {
  readonly swappedOpens: boolean;
  readonly swappedListed: boolean;
}

export function probeNameOf(names: readonly string[]): string | null {
  return names.find((name) => swappedCase(name) !== name) ?? null;
}

export function nameCaseOf(probe: CaseProbe): NameCase {
  return probe.swappedOpens && !probe.swappedListed ? "ignored" : "significant";
}
