import type { ReactElement } from "react";
import { createBrowserRouter, RouterProvider } from "react-router";
import { DataProvider, type DataClient } from "../data";
import { StyleChoiceProvider } from "../features/settings/StyleChoiceProvider";
import { ThemeChoiceProvider } from "../features/settings/ThemeChoiceProvider";
import { appRoutes } from "./routes";
import { STYLE_OVERRIDES } from "./style-overrides";

const browserRouter = createBrowserRouter(appRoutes);

export interface AppProps {
  client: DataClient;
  initialThemeId: string;
  initialStyleId: string;
}

export function App({
  client,
  initialThemeId,
  initialStyleId,
}: AppProps): ReactElement {
  return (
    <DataProvider client={client}>
      <ThemeChoiceProvider initialThemeId={initialThemeId}>
        <StyleChoiceProvider
          initialStyleId={initialStyleId}
          overrides={STYLE_OVERRIDES}
        >
          <RouterProvider router={browserRouter} />
        </StyleChoiceProvider>
      </ThemeChoiceProvider>
    </DataProvider>
  );
}
