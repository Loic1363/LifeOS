import type { ReactElement } from "react";
import type { DrinksAreaProps } from "../src/features/areas/styled-areas";
import { useNarrowViewport } from "../src/ui/AppShell/use-narrow-viewport";
import {
  usePublishedNavigation,
  type PageSection,
} from "../src/ui/Sidebar/page-navigation";

const FIRST = "overview";

const SECTIONS: readonly {
  readonly key: string;
  readonly label: string | null;
  readonly entries: readonly (readonly [string, string, string?])[];
}[] = [
  { key: "first", label: null, entries: [[FIRST, "Overview"]] },
  {
    key: "alcohol",
    label: "Alcohol, this month",
    entries: [
      ["drinks", "Drinks", "6"],
      ["alcohol-free", "Alcohol-free days", "14"],
      ["energy", "Energy", "1,290"],
    ],
  },
  {
    key: "other",
    label: "Other drinks, today",
    entries: [
      ["water", "Water", "1 L"],
      ["coffee", "Coffee", "1"],
      ["soda", "Soda", "0 cl"],
    ],
  },
  {
    key: "body",
    label: "Body, this month",
    entries: [["weight", "Weight", "+0.2 kg"]],
  },
];

const PAGES = SECTIONS.flatMap((section) => section.entries);

const addressed = (key: string): string | null => (key === FIRST ? null : key);

export function PageWithSubPages({ views }: DrinksAreaProps): ReactElement {
  const onPhone = useNarrowViewport();
  const current = PAGES.find(([key]) => key === views.current)?.[0] ?? FIRST;
  const index = PAGES.findIndex(([key]) => key === current);
  const previous = PAGES[index - 1];
  const next = PAGES[index + 1];
  const sections: readonly PageSection[] = SECTIONS.map((section) => ({
    key: section.key,
    label: section.label,
    entries: section.entries.map(([key, label, value]) => ({
      key,
      label,
      href: views.hrefOf(addressed(key)),
      value,
    })),
  }));
  usePublishedNavigation(
    onPhone
      ? null
      : {
          title: "Drinks",
          label: "Drinks pages",
          current,
          sections,
          onOpen: (key) => {
            views.open(addressed(key));
          },
        },
  );
  return (
    <section>
      <h1>{PAGES[index]?.[1]}</h1>
      {previous !== undefined && (
        <button
          type="button"
          aria-label={`Previous page: ${previous[1]}`}
          onClick={() => {
            views.open(addressed(previous[0]));
          }}
        />
      )}
      {next !== undefined && (
        <button
          type="button"
          aria-label={`Next page: ${next[1]}`}
          onClick={() => {
            views.open(addressed(next[0]));
          }}
        />
      )}
    </section>
  );
}
