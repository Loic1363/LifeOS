import { useMemo, type ReactElement, type ReactNode } from "react";
import {
  studioLookOf,
  studioTabsLookOf,
  studioTodayLookOf,
  type StudioTabsArea,
} from "../../style";
import { useNarrowViewport } from "../AppShell/use-narrow-viewport";
import { ThemeScope, useTheme } from "../theme/ThemeProvider";

export interface StudioScopeProps {
  className?: string | undefined;
  look?: "window" | "tabs" | "today";
  area?: StudioTabsArea | undefined;
  children: ReactNode;
}

export function StudioScope({
  className,
  look: named = "window",
  area,
  children,
}: StudioScopeProps): ReactElement {
  const theme = useTheme();
  const onPhone = useNarrowViewport();
  const look = useMemo(() => {
    switch (named) {
      case "tabs":
        return studioTabsLookOf(theme, area);
      case "today":
        return studioTodayLookOf(theme);
      case "window":
        return studioLookOf(theme, onPhone);
    }
  }, [theme, named, onPhone, area]);
  return (
    <ThemeScope
      theme={look.theme}
      properties={look.properties}
      className={className}
    >
      {children}
    </ThemeScope>
  );
}
