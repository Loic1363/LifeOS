import type { IconGlyph } from "../Icon/Icon";
import type { PageEntry, PageSection } from "../Sidebar/page-navigation";

export interface PhoneTab {
  readonly key: string;
  readonly label: string;
  readonly glyph: IconGlyph;
  readonly entries: readonly string[];
}

export function entriesOf(
  sections: readonly PageSection[],
): readonly PageEntry[] {
  return sections.flatMap((section) => section.entries);
}

export interface Neighbors {
  readonly previous: PageEntry | null;
  readonly next: PageEntry | null;
}

export function neighborsOf(
  entries: readonly PageEntry[],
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
  entries: readonly PageEntry[],
  current: string,
): readonly PageEntry[] {
  const tab = tabs.find((each) => each.entries.includes(current));
  return tab === undefined || tab.entries.length < 2
    ? []
    : entries.filter((entry) => tab.entries.includes(entry.key));
}
