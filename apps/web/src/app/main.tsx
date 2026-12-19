import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "../style/fonts";
import "../style/global.css";
import { createDataClient } from "../data";
import { applyTheme, browserFirstPaintStorage, themeRegistry } from "../style";
import { App } from "./App";
import { firstAppearance } from "./first-appearance";

const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error("The page has no #root element to render LifeOS into");
}

const client = createDataClient();
const storage = browserFirstPaintStorage();
const { themeId, styleId, language } = await firstAppearance({
  storage,
  client,
});

document.documentElement.lang = language;
applyTheme(themeRegistry.resolve(themeId), document.documentElement);

createRoot(rootElement).render(
  <StrictMode>
    <App
      client={client}
      initialThemeId={themeId}
      initialStyleId={styleId}
      initialLanguage={language}
    />
  </StrictMode>,
);
