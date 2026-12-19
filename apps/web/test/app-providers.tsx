import type { ReactElement, ReactNode } from "react";
import { STYLE_OVERRIDES } from "../src/app/style-overrides";
import type { Language } from "../src/language";
import { type DataClient, DataProvider } from "../src/data";
import { LanguageChoiceProvider } from "../src/features/settings/LanguageChoiceProvider";
import { StyleChoiceProvider } from "../src/features/settings/StyleChoiceProvider";
import { ThemeChoiceProvider } from "../src/features/settings/ThemeChoiceProvider";
import {
  CLASSIC_STYLE_ID,
  defaultTheme,
  type FirstPaintStorage,
  type ThemeRegistry,
} from "../src/style";

export interface AppProvidersProps {
  client: DataClient;
  initialThemeId?: string;
  initialStyleId?: string;
  initialLanguage?: Language;
  registry?: ThemeRegistry;
  storage?: FirstPaintStorage;
  children: ReactNode;
}

export function AppProviders({
  client,
  initialThemeId = defaultTheme.id,
  initialStyleId = CLASSIC_STYLE_ID,
  initialLanguage = "en",
  registry,
  storage,
  children,
}: AppProvidersProps): ReactElement {
  return (
    <DataProvider client={client}>
      <LanguageChoiceProvider
        initialLanguage={initialLanguage}
        {...(storage === undefined ? {} : { storage })}
      >
        <ThemeChoiceProvider
          initialThemeId={initialThemeId}
          {...(registry === undefined ? {} : { registry })}
          {...(storage === undefined ? {} : { storage })}
        >
          <StyleChoiceProvider
            initialStyleId={initialStyleId}
            overrides={STYLE_OVERRIDES}
            {...(storage === undefined ? {} : { storage })}
          >
            {children}
          </StyleChoiceProvider>
        </ThemeChoiceProvider>
      </LanguageChoiceProvider>
    </DataProvider>
  );
}
