import type { ReactElement } from "react";
import { createBrowserRouter, RouterProvider } from "react-router";
import { DataProvider, type DataClient } from "../data";
import { ThemeChoiceProvider } from "../features/settings/ThemeChoiceProvider";
import { appRoutes } from "./routes";

const browserRouter = createBrowserRouter(appRoutes);

export interface AppProps {
  client: DataClient;
  initialThemeId: string;
}

export function App({ client, initialThemeId }: AppProps): ReactElement {
  return (
    <DataProvider client={client}>
      <ThemeChoiceProvider initialThemeId={initialThemeId}>
        <RouterProvider router={browserRouter} />
      </ThemeChoiceProvider>
    </DataProvider>
  );
}
