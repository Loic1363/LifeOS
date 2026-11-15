import type { ReactElement } from "react";
import { createBrowserRouter, RouterProvider } from "react-router";
import { DataProvider } from "../data";
import { appRoutes } from "./routes";

const browserRouter = createBrowserRouter(appRoutes);

export function App(): ReactElement {
  return (
    <DataProvider>
      <RouterProvider router={browserRouter} />
    </DataProvider>
  );
}
