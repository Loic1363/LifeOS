import type { IconGlyph } from "../Icon/Icon";

export interface SourceEntry {
  readonly key: string;
  readonly label: string;
  readonly href: string;
  readonly glyph?: IconGlyph;
  readonly value?: string | undefined;
}

export interface SourceSection {
  readonly key: string;
  readonly label: string | null;
  readonly entries: readonly SourceEntry[];
}

export interface PhoneTab {
  readonly key: string;
  readonly label: string;
  readonly glyph: IconGlyph;
  readonly entries: readonly string[];
}

export function entriesOf(
  sections: readonly SourceSection[],
): readonly SourceEntry[] {
  return sections.flatMap((section) => section.entries);
}

export interface Neighbors {
  readonly previous: SourceEntry | null;
  readonly next: SourceEntry | null;
}

export function neighborsOf(
  entries: readonly SourceEntry[],
  current: string,
): Neighbors {
  const index = entries.findIndex((entry) => entry.key === current);
  return {
    previous: entries[index - 1] ?? null,
    next: index === -1 ? null : (entries[index + 1] ?? null),
  };
}

export function siblingsOnPhone(
  tabs: readonly PhoneTab[],
  entries: readonly SourceEntry[],
  current: string,
): readonly SourceEntry[] {
  const tab = tabs.find((each) => each.entries.includes(current));
  return tab === undefined || tab.entries.length < 2
    ? []
    : entries.filter((entry) => tab.entries.includes(entry.key));
}
