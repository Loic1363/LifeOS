import { useMemo, type ReactElement, type ReactNode } from "react";
import { studioLookOf } from "../../style";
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
  const look = useMemo(() => studioLookOf(theme), [theme]);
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
