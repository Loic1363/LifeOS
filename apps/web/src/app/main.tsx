import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "../style/fonts";
import "../style/global.css";
import { applyTheme, lightTheme } from "../style";
import { App } from "./App";

const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error("The page has no #root element to render LifeOS into");
}

applyTheme(lightTheme, document.documentElement);

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
