import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { baseCss } from "./parts.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const repository = path.resolve(here, "../../../../..");
const read = (name) => fs.readFileSync(path.join(here, "shell", name), "utf8");

const fontsUrl = pathToFileURL(
  path.join(repository, "node_modules/@fontsource/onest/files"),
).href;
const shellCss = read("shell.css").replaceAll("__FONTS__", fontsUrl);
const shellHtml = read("shell.html");
const headerHtml = read("header.html");
const tokens = JSON.parse(read("tokens.json"));

const CAPTURED_DATE = "Sun 29 Nov";
const CAPTURED_ISO = "2026-11-29";
const ACTIONS_OPENING = /<div class="_actions_[^"]+">/;
const PRIMARY_BUTTON = 'data-variant="primary"';

export function appHeader(day, beforeLogDay = "") {
  return headerHtml
    .replace(`>${CAPTURED_DATE}<`, `>${day.date.short}<`)
    .replaceAll(CAPTURED_ISO, day.date.iso)
    .replace(ACTIONS_OPENING, (opening) => `${opening}${beforeLogDay}`)
    .replace(PRIMARY_BUTTON, `${PRIMARY_BUTTON} data-check="log"`);
}

export function pageHtml({ title, theme, direction, css, content }) {
  const { style, attributes } = tokens[theme];
  const rootAttributes = Object.entries(attributes)
    .map(([name, value]) => `${name}="${value}"`)
    .join(" ");
  const body = shellHtml.replace(
    "<!--CONTENT-->",
    `<div class="mock" data-direction="${direction}">${content}</div>`,
  );
  return `<!doctype html>
<html ${rootAttributes}>
<head>
<meta charset="utf-8">
<title>${title}</title>
<style>:root { ${style} }</style>
<style>${shellCss}</style>
<style>${baseCss}</style>
<style>${css}</style>
</head>
<body><div id="root">${body}</div></body>
</html>
`;
}
