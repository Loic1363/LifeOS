import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const repository = path.resolve(here, "../../../../..");
const fontsUrl = pathToFileURL(
  path.join(repository, "node_modules/@fontsource/onest/files"),
).href;
const tokens = JSON.parse(
  fs.readFileSync(path.join(here, "shell", "tokens.json"), "utf8"),
);

const fontFace = (weight) =>
  `@font-face { font-family: Onest; font-weight: ${String(weight)}; src: url("${fontsUrl}/onest-latin-${String(weight)}-normal.woff2") format("woff2"); }`;

export function summaryPage(directions) {
  const cells = directions
    .map(
      (direction) => `<figure class="cell">
  <img src="${direction.image}" alt="">
  <figcaption><b>${String(direction.number)} · ${direction.name}</b><span>${direction.idea}</span></figcaption>
</figure>`,
    )
    .join("");
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Today, seven directions</title>
<style>
${[400, 500, 600].map(fontFace).join("\n")}
:root { ${tokens.default.style} }
body { margin: 0; padding: var(--space-10) var(--space-8) var(--space-12); background: var(--color-surface-canvas); color: var(--color-text-primary); font: var(--text-body-large); }
h1 { margin: 0; font: var(--text-display); }
.lede { margin: var(--space-2) 0 var(--space-8); color: var(--color-text-muted); font: var(--text-reading); }
.grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: var(--space-8) var(--space-6); }
.cell { display: flex; flex-direction: column; gap: var(--space-3); margin: 0; }
.cell img { display: block; width: 100%; border: var(--border-hairline) solid var(--color-border-control); border-radius: var(--radius-lg); }
figcaption { display: flex; flex-direction: column; gap: var(--space-1); }
figcaption b { font: var(--text-heading-sm); }
figcaption span { color: var(--color-text-muted); font: var(--text-body); }
.key { display: flex; flex-direction: column; justify-content: center; gap: var(--space-2); padding: var(--space-6); border-radius: var(--radius-lg); background: var(--surface-hatched); color: var(--color-text-secondary); font: var(--text-body); }
.key b { color: var(--color-text-primary); font: var(--text-title); }
</style>
</head>
<body>
<h1>Today, seven directions</h1>
<p class="lede">Design exploration 06. The same busy day in each: Sunday 29 November 2026 at 21:40, demo data. Each thumbnail is what is seen without scrolling at 1920 × 1080.</p>
<div class="grid">
${cells}
<div class="key"><b>How to read</b><span>1, 2, 4, 5 and 6 are drawn with the Default tokens, 3 with Default Dark.</span><span>7 is direction 3 in a light look close to the references.</span><span>Each has a full-page image and a quiet-day image beside it in this folder.</span></div>
</div>
</body>
</html>
`;
}
