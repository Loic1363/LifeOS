import type { ReactElement } from "react";
import { createBrowserRouter, RouterProvider } from "react-router";
import type { Language } from "../language";
import { DataProvider, type DataClient } from "../data";
import { LanguageChoiceProvider } from "../features/settings/LanguageChoiceProvider";
import { StyleChoiceProvider } from "../features/settings/StyleChoiceProvider";
import { ThemeChoiceProvider } from "../features/settings/ThemeChoiceProvider";
import { appRoutes } from "./routes";
import { STYLE_OVERRIDES } from "./style-overrides";

const browserRouter = createBrowserRouter(appRoutes);

export interface AppProps {
  client: DataClient;
  initialThemeId: string;
  initialStyleId: string;
  initialLanguage: Language;
}

export function App({
  client,
  initialThemeId,
  initialStyleId,
  initialLanguage,
}: AppProps): ReactElement {
  return (
    <DataProvider client={client}>
      <LanguageChoiceProvider initialLanguage={initialLanguage}>
        <ThemeChoiceProvider initialThemeId={initialThemeId}>
          <StyleChoiceProvider
            initialStyleId={initialStyleId}
            overrides={STYLE_OVERRIDES}
          >
            <RouterProvider router={browserRouter} />
          </StyleChoiceProvider>
        </ThemeChoiceProvider>
      </LanguageChoiceProvider>
    </DataProvider>
  );
}
