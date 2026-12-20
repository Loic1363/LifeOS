import {
  createContext,
  useContext,
  useLayoutEffect,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import type { IconGlyph } from "../Icon/Icon";

export interface PageEntry {
  readonly key: string;
  readonly label: string;
  readonly href: string;
  readonly glyph?: IconGlyph;
  readonly value?: string | undefined;
}

export interface PageSection {
  readonly key: string;
  readonly label: string | null;
  readonly entries: readonly PageEntry[];
}

export interface PageNavigation {
  readonly title: string;
  readonly label: string;
  readonly current: string;
  readonly sections: readonly PageSection[];
  readonly onOpen: (key: string) => void;
}

type Publish = (navigation: PageNavigation | null) => void;

const PublishedNavigation = createContext<PageNavigation | null>(null);

const PublishNavigation = createContext<Publish>(() => undefined);

export interface PageNavigationProviderProps {
  children: ReactNode;
}

export function PageNavigationProvider({
  children,
}: PageNavigationProviderProps): ReactElement {
  const [navigation, setNavigation] = useState<PageNavigation | null>(null);
  return (
    <PublishNavigation.Provider value={setNavigation}>
      <PublishedNavigation.Provider value={navigation}>
        {children}
      </PublishedNavigation.Provider>
    </PublishNavigation.Provider>
  );
}

export function usePageNavigation(): PageNavigation | null {
  return useContext(PublishedNavigation);
}

export function usePublishedNavigation(
  navigation: PageNavigation | null,
): void {
  const publish = useContext(PublishNavigation);
  useLayoutEffect(() => {
    publish(navigation);
  });
  useLayoutEffect(
    () => () => {
      publish(null);
    },
    [publish],
  );
}
