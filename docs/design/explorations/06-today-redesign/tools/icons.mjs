import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const ICON_NAMES = [
  "add",
  "alt-arrow-right",
  "alt-arrow-down",
  "arrow-right",
  "arrow-right-up",
  "arrow-right-down",
  "calendar-minimalistic",
  "check-circle",
  "check-read",
  "clock-circle",
  "close-circle",
  "cup-star",
  "danger-circle",
  "flag",
  "info-circle",
  "medal-ribbon",
  "menu-dots",
  "pen",
  "round-arrow-right",
  "target",
];

const drawings = new Map();

for (const name of ICON_NAMES) {
  const exported = await import(`@solar-icons/react/linear/${name}`);
  const [component] = Object.values(exported);
  drawings.set(name, renderToStaticMarkup(createElement(component, {})));
}

export function icon(name, size = "md") {
  const drawing = drawings.get(name);
  if (drawing === undefined) {
    throw new Error(`Icon "${name}" is not loaded`);
  }
  return `<span class="ic" data-size="${size}">${drawing}</span>`;
}
