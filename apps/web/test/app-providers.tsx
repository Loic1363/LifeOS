import type { ReactElement, ReactNode } from "react";
import { type DataClient, DataProvider } from "../src/data";
import { ThemeChoiceProvider } from "../src/features/settings/ThemeChoiceProvider";
import {
  defaultTheme,
  type FirstPaintStorage,
  type ThemeRegistry,
} from "../src/style";

export interface AppProvidersProps {
  client: DataClient;
  initialThemeId?: string;
  registry?: ThemeRegistry;
  storage?: FirstPaintStorage;
  children: ReactNode;
}

export function AppProviders({
  client,
  initialThemeId = defaultTheme.id,
  registry,
  storage,
  children,
}: AppProvidersProps): ReactElement {
  return (
    <DataProvider client={client}>
      <ThemeChoiceProvider
        initialThemeId={initialThemeId}
        {...(registry === undefined ? {} : { registry })}
        {...(storage === undefined ? {} : { storage })}
      >
        {children}
      </ThemeChoiceProvider>
    </DataProvider>
  );
}
