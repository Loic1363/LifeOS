import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "../style/fonts";
import "../style/global.css";
import { createDataClient } from "../data";
import { applyTheme, browserFirstPaintStorage, themeRegistry } from "../style";
import { App } from "./App";
import { firstThemeId } from "./first-theme";

const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error("The page has no #root element to render LifeOS into");
}

const client = createDataClient();
const storage = browserFirstPaintStorage();
const themeId = await firstThemeId({ storage, client });

applyTheme(themeRegistry.resolve(themeId), document.documentElement);

createRoot(rootElement).render(
  <StrictMode>
    <App client={client} initialThemeId={themeId} />
  </StrictMode>,
);
