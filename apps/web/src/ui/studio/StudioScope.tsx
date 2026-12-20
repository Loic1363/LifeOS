import { useMemo, type ReactElement, type ReactNode } from "react";
import { studioLookOf } from "../../style";
import { useNarrowViewport } from "../AppShell/use-narrow-viewport";
import { ThemeScope, useTheme } from "../theme/ThemeProvider";

export interface StudioScopeProps {
  className?: string | undefined;
  children: ReactNode;
}

export function StudioScope({
  className,
  children,
}: StudioScopeProps): ReactElement {
  const theme = useTheme();
  const onPhone = useNarrowViewport();
  const look = useMemo(() => studioLookOf(theme, onPhone), [theme, onPhone]);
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
