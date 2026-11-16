// Builds the sheets of exploration 04 as HTML pages, and preview.html.
// Usage: node build.mjs <work-dir>
//   <work-dir>   receives the pages to screenshot and jobs.json for shoot.mjs
//   preview.html is written next to this folder (the exploration directory).
// Optional: node build.mjs <work-dir> --sprites <dir> also writes the sprite atlases as PNG.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { COLORS, Grid, strip } from "./pixel.mjs";
import {
  CELL, GROUND_Y, IDLE_FRAMES, PRESETS, STAGES, WALK_FRAMES, WALK_MS,
  drawCell, drawCharacter, drawProp, withBubble,
} from "./character.mjs";
import { SCENE_DX, SCENE_H, SCENE_NAMES, SCENE_W, drawScene, drawSceneCell } from "./scenes.mjs";
import { BADGE, CATEGORIES, TIERS, drawBadge } from "./badges.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(here, "..");
const work = path.resolve(process.argv[2] ?? path.join(outDir, ".work"));
fs.mkdirSync(work, { recursive: true });

// ---------------------------------------------------------------- shared
const fontDir = path.resolve(here, "../../../../../node_modules/@fontsource/onest/files");
const fontFace = [400, 500, 600]
  .map((w) => {
    const f = path.join(fontDir, `onest-latin-${w}-normal.woff2`);
    if (!fs.existsSync(f)) return "";
    return `@font-face{font-family:Onest;font-weight:${w};font-display:block;src:url(data:font/woff2;base64,${fs.readFileSync(f).toString("base64")}) format("woff2")}`;
  })
  .join("\n");

const BASE_CSS = `
${fontFace}
*{box-sizing:border-box;margin:0;padding:0}
:root{--ink:#141414;--secondary:#4d4d4d;--muted:#5c5c5c;--hairline:#eeeeee;--soft:#f4f4f4;--track:#ececec;--canvas:#fcfbfc;--sidebar:#f7f7f7}
html{background:#fff}
body{font-family:Onest,system-ui,sans-serif;color:var(--ink);font-size:14px;line-height:1.45;background:#fff;-webkit-font-smoothing:antialiased}
img.px,.px{image-rendering:pixelated;display:block}
.sq{display:inline-block;width:10px;height:10px;border-radius:3px;flex:none}
h1{font-size:22px;font-weight:600;letter-spacing:-0.01em}
h2{font-size:16px;font-weight:600}
.muted{color:var(--muted)}
.small{font-size:13px}
`;

const img = (grid, scale, alt = "", extra = "") =>
  `<img class="px" alt="${alt}" src="${grid.dataURL()}" width="${grid.w * scale}" height="${grid.h * scale}"${extra}>`;

const DIRS = {
  A: { key: "A", name: "Mono", sprite: "A", line: "Ink and two greys. Each trait keeps one pixel of its area colour." },
  B: { key: "B", name: "Accent", sprite: "B", line: "Greys, plus the area colour on the detail that shows each trait." },
  C: { key: "C", name: "Scene", sprite: "B", line: "The Accent character inside a small scene that changes with the stage." },
};
const LEVELS = ["Levels 1 to 3", "Levels 4 to 7", "Levels 8 to 11", "Levels 12 to 15", "Levels 16 to 19", "Levels 20 to 24", "Level 25 and up"];
const NEUTRAL = { sleep: 2, weight: 1, activity: 1, social: 1, gym: 1, learning: 0 };

// One picture of the character in a direction: a 48 x 48 cell, or a 64 x 48 scene for C.
function picture(dir, o) {
  if (dir === "C") return drawSceneCell(o);
  return drawCell({ ...o, dir });
}

function sheet(title, sub, right, body, css = "", w = 1600, h = 1000) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${title}</title><style>${BASE_CSS}
body{width:${w}px;height:${h}px;overflow:hidden;padding:28px 32px}
header{display:flex;align-items:baseline;gap:18px;margin-bottom:26px}
header .sub{color:var(--muted)}
header .right{margin-left:auto;color:var(--muted);font-size:13px}
.cap{margin-top:8px;font-size:13px;line-height:1.35}
.cap b{font-weight:500;display:block;font-size:14px}
.label{font-size:13px;color:var(--muted);margin-bottom:10px}
.row{display:flex}
${css}</style></head><body><header><h1>${title}</h1><p class="sub">${sub}</p><p class="right">${right}</p></header>${body}</body></html>`;
}

// ---------------------------------------------------------------- direction sheets
const PALETTES = {
  A: [["ink", "outline, hair, shoes"], ["shade", "fur, trousers, far limbs"], ["tone", "light fur, jumper, props"], ["paper", "skin, shirt"]],
  B: [["ink", "outline, hair"], ["dark", "far limbs, shoes, bag"], ["shade", "fur, trousers"], ["tone", "light fur, jumper, props"], ["paper", "skin, shirt"]],
  C: [["ink", "outline, hair"], ["dark", "far limbs, shoes"], ["shade", "fur, scenery lines"], ["tone", "jumper, scenery"], ["mist", "scenery fills"], ["ground", "ground line"]],
};
const ACCENTS = [["sleep", "Sleep", "under the eye"], ["body", "Body", "waist band"], ["activity", "Activity", "ankle band"], ["social", "Social", "neck band"], ["gym", "Gym", "wristband"], ["learning", "Learning", "glasses"]];

function directionSheet(dir) {
  const D = DIRS[dir];
  const big = dir === "C" ? 3 : 4;
  const stages = STAGES.map(
    (S, i) => `<div>${img(picture(dir, { stage: i, cond: NEUTRAL }), big, S.name)}<p class="cap"><b>${i + 1}. ${S.name}</b><span class="muted">${LEVELS[i]}${dir === "C" ? ", " + SCENE_NAMES[i].toLowerCase() : ""}</span></p></div>`,
  ).join("");
  const small = (preset) => STAGES.map((_, i) => img(picture(dir, { stage: i, cond: PRESETS[preset] }), 2)).join("");
  const hero = img(picture(dir, { stage: 3, cond: PRESETS.average }), 6, "Stage 4 at 6x");

  // The passes of one sprite, apart and together.
  const one = drawCharacter({ stage: 6, dir: D.sprite, cond: { ...PRESETS.average, sleep: 0 } });
  const pass = (layers) => {
    if (layers.length > 2) return one.grid;
    const g = new Grid(CELL, CELL);
    for (const l of layers) if (one.passes[l]) g.blit(one.passes[l]);
    return g;
  };
  const passes = [
    ["Stage body", "legs, head, clothes", ["body"]],
    ["Silhouette", "weight", ["silhouette"]],
    ["Arms and belly", "gym", ["arms"]],
    ["Eyes", "sleep", ["eyes"]],
    ["Accessories", "learning, and the bands", ["accessory", "posture"]],
    ["Together", "posture moves the skeleton", ["body", "silhouette", "arms", "eyes", "accessory", "posture"]],
  ]
    .map(([name, what, layers]) => `<div>${img(pass(layers).crop(2, 0, 30, 48), 4, name)}<p class="cap"><b>${name}</b><span class="muted">${what}</span></p></div>`)
    .join("");

  const chips = PALETTES[dir]
    .map(([c, role]) => `<li><i style="background:${COLORS[c]}"></i><span>${COLORS[c]}</span><span class="muted">${role}</span></li>`)
    .join("");
  const accents = ACCENTS.map(
    ([c, name, where]) => `<li><i style="background:${COLORS[c]}"></i><span>${name}</span><span class="muted">${dir === "A" ? "one pixel: " : ""}${where}</span></li>`,
  ).join("");

  const body = `
<div class="row stages">${stages}</div>
<div class="row lower">
  <div class="smalls">
    <p class="label">At 2&times;, a bad month on every stage</p><div class="row s2">${small("bad")}</div>
    <p class="label" style="margin-top:18px">At 2&times;, a great month on every stage</p><div class="row s2">${small("great")}</div>
  </div>
  <div class="hero"><p class="label">At 6&times;, an average month</p>${hero}</div>
  ${dir === "C" ? "" : `<div class="pal"><p class="label">Greys</p><ul>${chips}</ul><p class="label" style="margin-top:14px">Area colours</p><ul>${accents}</ul></div>`}
</div>
<div class="row bottom">
  <div><p class="label">One sprite, pass by pass (stage 7, at 4&times;)</p><div class="row passes">${passes}</div></div>
  ${dir === "C" ? `<div class="pal wide"><p class="label">Greys</p><ul>${chips}</ul></div><div class="pal wide"><p class="label">Area colours</p><ul>${accents}</ul></div>` : ""}
</div>`;
  const css = `
.stages{gap:${dir === "C" ? 24 : 24}px}
.stages>div{width:192px}
.lower{margin-top:${dir === "C" ? 22 : 12}px;gap:40px;align-items:flex-start}
.s2{gap:${dir === "C" ? 8 : 14}px}
.bottom{margin-top:${dir === "C" ? 14 : 4}px;gap:48px;align-items:flex-start}
.passes{gap:14px}.passes>div{width:124px}
.pal ul{list-style:none;display:grid;gap:5px}
.pal li{display:grid;grid-template-columns:16px 64px 1fr;gap:10px;align-items:center;font-size:13px}
.pal i{width:16px;height:16px;border-radius:4px;border:1px solid var(--hairline)}
.pal.wide{width:280px}
`;
  return sheet(`Direction ${dir} — ${D.name}`, D.line, `LifeOS · Character · the seven stages at ${big}×, a 48 × 48 pixel sprite`, body, css);
}

// ---------------------------------------------------------------- conditions sheets
const TRAITS = [
  { key: "sleep", area: "sleep", name: "Sleep", note: "eyes, shown at 6×", labels: ["Heavy shadows", "Light shadows", "No shadows"], view: "head" },
  { key: "weight", area: "body", name: "Weight", note: "silhouette", labels: ["Heavier", "Middle", "Leaner"] },
  { key: "activity", area: "activity", name: "Activity", note: "walk, one frame of each", labels: ["Slow, breath puff", "Normal", "Brisk"], view: "walk" },
  { key: "social", area: "social", name: "Social", note: "posture", labels: ["Hunched, gaze lowered", "Neutral", "Upright and open"] },
  { key: "gym", area: "gym", name: "Gym", note: "arms and belly", labels: ["Soft", "Middle", "Defined"] },
  { key: "learning", area: "learning", name: "Learning", note: "a detail, present or absent", labels: ["Absent", "Glasses", "or a book", "or a word"], view: "learning" },
];
const WORDS = {
  sleep: ["heavy shadows", "light shadows", "no shadows"],
  weight: ["heavier silhouette", "middle silhouette", "leaner silhouette"],
  activity: ["slow walk, out of breath", "normal walk", "brisk walk"],
  social: ["hunched, gaze lowered", "neutral posture", "upright and open"],
  gym: ["soft arms and belly", "arms taking shape", "defined arms and belly"],
  learning: ["no glasses", "glasses on"],
};

function conditionsSheet(dir) {
  const D = DIRS[dir];
  const sprite = D.sprite;
  const cell = (o) => {
    if (dir !== "C") return drawCell({ stage: 6, dir: sprite, ...o });
    // The scene, cropped to the character's cell.
    return drawSceneCell({ stage: 6, ...o }).crop(SCENE_DX - 2, 0, CELL, CELL);
  };
  const groups = TRAITS.map((T) => {
    let cells;
    if (T.view === "head") {
      cells = [0, 1, 2].map((v) => {
        const a = drawCharacter({ stage: 6, dir: sprite, cond: { ...NEUTRAL, [T.key]: v } }).anchors.head;
        return img(cell({ cond: { ...NEUTRAL, [T.key]: v } }).crop(a.x - 6 + (dir === "C" ? 2 : 0), Math.max(0, a.y - 3), 24, 24), 6, T.labels[v]);
      });
    } else if (T.view === "walk") {
      cells = [0, 1, 2].map((v) => img(cell({ anim: "walk", frame: 2, speed: v, cond: { ...NEUTRAL, activity: v }, puff: v === 0 ? 2 : undefined }), 3, T.labels[v]));
    } else if (T.view === "learning") {
      const stand = (style) => {
        const r = drawCharacter({ stage: 6, dir: sprite, cond: { ...NEUTRAL, learning: style ? 1 : 0 }, learningStyle: style ?? "glasses", farArm: style === "book" ? undefined : [4, 10] });
        const g = new Grid(CELL, CELL);
        if (dir === "C") g.blit(drawScene(6).crop(SCENE_DX, 0, CELL, CELL));
        else g.rect(0, GROUND_Y, CELL, 1, "ground");
        g.blit(withBubble(r));
        return img(g.crop(4, 0, 36, 48), 3, style ?? "absent");
      };
      cells = [stand(null), stand("glasses"), stand("book"), stand("bubble")];
    } else {
      cells = [0, 1, 2].map((v) => img(cell({ cond: { ...NEUTRAL, [T.key]: v } }), 3, T.labels[v]));
    }
    return `<section><h2><i class="sq" style="background:${COLORS[T.area]}"></i>${T.name}<span class="muted">${T.note}</span></h2>
<div class="row cells${T.view === "learning" ? " four" : ""}">${cells.map((c, i) => `<div>${c}<p class="cap">${T.labels[i]}</p></div>`).join("")}</div></section>`;
  }).join("");

  const months = [
    ["bad", "A bad month"],
    ["average", "An average month"],
    ["great", "A great month"],
  ]
    .map(([p, name]) => {
      const c = PRESETS[p];
      const lines = TRAITS.map((T) => `<li><i class="sq" style="background:${COLORS[T.area]}"></i>${WORDS[T.key][c[T.key]]}</li>`).join("");
      return `<div class="month">${img(picture(dir, { stage: 6, cond: c }), dir === "C" ? 4 : 5, name)}<div><h2>${name}</h2><ul>${lines}</ul></div></div>`;
    })
    .join("");

  const css = `
.traits{display:grid;grid-template-columns:repeat(3,456px);gap:26px 84px}
section h2{display:flex;align-items:center;gap:8px;margin-bottom:12px}
section h2 .muted{font-weight:400;font-size:13px;margin-left:4px}
.cells{gap:12px}.cells>div{width:144px}.cells.four{gap:8px}.cells.four>div{width:108px}
.cap{margin-top:6px}
.months{display:flex;gap:40px;margin-top:8px}
.month{display:flex;gap:20px;align-items:center;width:486px}
.month ul{list-style:none;margin-top:8px;display:grid;gap:3px;font-size:13px}
.month li{display:flex;gap:8px;align-items:center}
`;
  const body = `<div class="traits">${groups}</div><p class="label" style="margin-top:34px">Every trait together, at ${dir === "C" ? 4 : 5}&times;</p><div class="months">${months}</div>`;
  return sheet(`Conditions ${dir} — ${D.name}`, "The desk stage. Each trait from worst to best with the others held in the middle, then three months.", "LifeOS · Character · traits at 3× unless noted", body, css);
}

// ---------------------------------------------------------------- walk sheet
function walkSheet(dir = "B") {
  const names = ["Slow, out of shape", "Normal", "Brisk"];
  const strips = [0, 1, 2]
    .map((v) => {
      const frames = [...Array(WALK_FRAMES)].map((_, f) => drawCell({ stage: 6, dir, anim: "walk", frame: f, speed: v, cond: { ...PRESETS.average, activity: v } }).crop(0, 0, 40, 48));
      const cycle = (WALK_MS[v] * WALK_FRAMES) / 1000;
      const px = STAGES[6].step[v] * 4;
      return `<div class="speed"><div class="row frames">${frames.map((g, f) => `<div>${img(g, 3)}<p class="n">${f + 1}</p></div>`).join("")}</div>
<div class="meta"><h2>${names[v]}</h2><p class="small muted">${WALK_MS[v]} ms a frame, ${cycle.toFixed(2).replace(/0$/, "")} s a cycle<br>${px} px forward per cycle at 1×<br>${v === 0 ? "breath puff on frames 2 to 4" : v === 1 ? "the body rises and falls by 1 px" : "leans 5° forward, wider arm swing"}</p></div></div>`;
    })
    .join("");
  const all = STAGES.map((S, i) => {
    const frames = [0, 2, 4, 6].map((f) => img(drawCell({ stage: i, dir, anim: "walk", frame: f, speed: 1, cond: PRESETS.average }).crop(0, 0, 44, 48), 2)).join("");
    return `<div><div class="row">${frames}</div><p class="cap">${i + 1}. ${S.name}</p></div>`;
  }).join("");
  const still = img(drawCell({ stage: 6, dir, anim: "idle", frame: 0, cond: PRESETS.average }), 2);
  const css = `
.speed{display:flex;gap:28px;align-items:center;margin-bottom:10px}
.frames>div{width:120px}.n{font-size:12px;color:var(--muted);text-align:center;margin-top:2px}
.meta{width:300px}.meta h2{margin-bottom:4px}
.all{display:grid;grid-template-columns:repeat(4,352px);gap:14px 30px;margin-top:8px}
.all .cap{margin-top:2px}
.still{position:absolute;right:32px;bottom:34px;display:flex;gap:14px;align-items:flex-end;width:330px}
`;
  const body = `<p class="label">Stage 7, eight frames a cycle, at 3&times;</p>${strips}
<p class="label" style="margin-top:14px">Every stage at the normal speed: frames 1, 3, 5 and 7, at 2&times;</p><div class="all">${all}</div>
<div class="still">${still}<p class="small muted">With reduced motion nothing moves: the walk and the idle loop are replaced by this one frame.</p></div>`;
  return sheet(`Walk ${dir} — three speeds`, "The activity trait: the same cycle with three strides and three tempos.", "LifeOS · Character · sprite strips, CSS steps()", body, css);
}

// ---------------------------------------------------------------- badge sheets
function badgeSheet(dir) {
  const D = DIRS[dir];
  const cats = CATEGORIES.slice(0, 4);
  const head = `<div class="hrow"><span></span><span>Locked</span>${TIERS.map((t) => `<span>${t}</span>`).join("")}</div>`;
  const grid = (scale) =>
    cats
      .map(
        (c) => `<div class="brow">${scale === 4 ? `<span class="cat"><i class="sq" style="background:${COLORS[c.area]}"></i>${c.name}</span>` : ""}${img(drawBadge({ category: c, tier: 2, dir, locked: true }), scale)}${TIERS.map((_, t) => img(drawBadge({ category: c, tier: t, dir }), scale)).join("")}</div>`,
      )
      .join("");
  const shapes = CATEGORIES.map((c) => `<div>${img(drawBadge({ category: c, tier: 0, dir }), 3)}<p class="cap"><b>${c.name}</b><span class="muted">${c.shape === "cap" ? "bottle cap" : c.shape === "square" ? "rounded square" : c.shape}</span></p></div>`).join("");
  const css = `
.wrap{display:flex;gap:56px;align-items:flex-start}
.hrow,.brow{display:grid;grid-template-columns:92px repeat(6,128px);gap:6px 16px;align-items:center}
.hrow{font-size:13px;color:var(--muted);margin-bottom:6px}.hrow span{text-align:center}
.brow{margin-bottom:6px}.cat{display:flex;gap:8px;align-items:center;font-weight:500}
.sm .brow{grid-template-columns:repeat(6,64px);gap:6px 10px;margin-bottom:8px}
.tiers{list-style:none;display:grid;gap:5px;font-size:13px;margin-top:22px;width:440px}
.tiers b{font-weight:500;display:inline-block;width:76px}
.shapes{gap:22px;margin-top:6px}.shapes>div{width:96px}
`;
  const body = `<div class="wrap"><div>${head}${grid(4)}</div>
<div><p class="label">The same at 2&times;</p><div class="sm">${grid(2)}</div>
<ul class="tiers"><li><b>Locked</b><span class="muted">the gold frame in grey, nothing filled</span></li><li><b>Bronze</b><span class="muted">a plain outline</span></li><li><b>Silver</b><span class="muted">an inner line</span></li><li><b>Gold</b><span class="muted">a grey rim and a ribbon end</span></li><li><b>Platinum</b><span class="muted">a laurel sprig on each side</span></li><li><b>Diamond</b><span class="muted">a solid rim and a gem on top</span></li></ul></div></div>
<p class="label" style="margin-top:20px">One shape per category (bronze, at 3&times;)</p><div class="row shapes">${shapes}</div>`;
  const line = { A: "Ink and greys; one pixel of the pictogram carries the area colour.", B: "The pictogram takes the area colour; frame and ornaments stay in ink and grey.", C: "As B, on the pale tint of the area." }[dir];
  return sheet(`Badges ${dir} — ${D.name}`, line, "LifeOS · Achievements · a 32 × 32 pixel badge, shown at 4×", body, css);
}

// ---------------------------------------------------------------- in context
const icon = (d) => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ICONS = {
  home: icon('<path d="M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z"/><path d="M10 20v-5h4v5"/>'),
  search: icon('<circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5"/>'),
  bell: icon('<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20a2 2 0 0 0 4 0"/>'),
  help: icon('<circle cx="12" cy="12" r="8.5"/><path d="M9.8 9.6a2.3 2.3 0 1 1 3.3 2.2c-.7.4-1.1.9-1.1 1.7"/><path d="M12 16.6v.1"/>'),
  sync: icon('<path d="M5 12a7 7 0 0 1 12-4.9L19 9"/><path d="M19 5v4h-4"/><path d="M19 12a7 7 0 0 1-12 4.9L5 15"/><path d="M5 19v-4h4"/>'),
  book: icon('<path d="M5 5h6a2 2 0 0 1 2 2v12a2 2 0 0 0-2-2H5z"/><path d="M19 5h-4a2 2 0 0 0-2 2"/><path d="M19 5v12h-4a2 2 0 0 0-2 2"/>'),
  gear: icon('<circle cx="12" cy="12" r="3"/><path d="M12 3.5v2.2M12 18.3v2.2M3.5 12h2.2M18.3 12h2.2M6 6l1.6 1.6M16.4 16.4 18 18M6 18l1.6-1.6M16.4 7.6 18 6"/>'),
  person: icon('<circle cx="12" cy="8.5" r="3.2"/><path d="M5.5 19.5a6.5 6.5 0 0 1 13 0"/>'),
  medal: icon('<circle cx="12" cy="14" r="5"/><path d="M9 9.8 6.5 4h4L12 7l1.5-3h4L15 9.8"/>'),
  flag: icon('<path d="M6 20V5"/><path d="M6 5h10l-2 3.5 2 3.5H6"/>'),
  plus: icon('<path d="M12 6v12M6 12h12"/>'),
  chev: icon('<path d="m8 10 4 4 4-4"/>'),
};

function inContext() {
  const cond = { sleep: 1, weight: 1, activity: 2, social: 2, gym: 1, learning: 1 };
  const hero = img(drawCell({ stage: 3, dir: "B", cond }), 8, "The character at stage 4");
  const next = img(drawCell({ stage: 4, dir: "B", cond, ground: false }).flat("tone"), 3, "Next stage, locked");
  const areas = [["Body", "body"], ["Sleep", "sleep"], ["Activity", "activity"], ["Heart", "heart"], ["Drinks", "drinks"], ["Social", "social"], ["Learning", "learning"], ["Gym", "gym"]];
  const traits = [
    ["sleep", "Sleep", "light shadows, 6 h 40 average", "gone from 7 h"],
    ["body", "Weight", "middle silhouette, 10.5 of 31.5 kg lost", "leaner from 21 kg lost"],
    ["activity", "Activity", "brisk walk, 19 km a week", "holds above 15 km"],
    ["social", "Social", "upright and open, 2 outings a week", "holds above 1.5 a week"],
    ["gym", "Gym", "arms taking shape, 2 sessions a week", "defined from 2.5 a week"],
    ["learning", "Learning", "glasses on, 4 episodes and 60 pages a week", "on from 2 sessions a week"],
  ];
  const badges = [
    ["running", 1, "Longest run, 10 km", "Silver", "Sun 15 Nov"],
    ["weight", 2, "10 kg lost", "Gold", "Thu 12 Nov"],
    ["drinks", 1, "15 days alcohol-free", "Silver", "Mon 9 Nov"],
    ["gym", 1, "12 sessions in 30 days", "Silver", "Sat 7 Nov"],
    ["logging", 2, "30 days logged in a row", "Gold", "Wed 28 Oct"],
    ["sleep", 0, "7 nights of 7 h", "Bronze", "Sun 25 Oct"],
  ];
  const byCat = [["running", 1, 6, 16], ["sleep", 0, 3, 12], ["weight", 2, 4, 12], ["gym", 1, 3, 14], ["learning", 0, 2, 14], ["social", 0, 2, 10], ["drinks", 1, 2, 12], ["logging", 2, 1, 14]];
  const css = `
body{width:1920px;height:1080px;overflow:hidden;background:var(--canvas);display:grid;grid-template-columns:232px 1fr}
aside{background:var(--sidebar);border-right:1px solid var(--hairline);padding:18px 10px;font-size:14px}
.brand{display:flex;align-items:center;gap:8px;font-weight:600;font-size:15px;padding:0 8px 22px}
.brand i{width:22px;height:22px;border-radius:7px;background:var(--ink);display:block}
nav p{font-size:13px;color:var(--muted);font-weight:500;padding:14px 8px 8px}
nav a{display:flex;align-items:center;gap:10px;height:33px;padding:0 10px;border-radius:8px;color:var(--secondary)}
nav a.on{background:#fff;border:1px solid var(--hairline);color:var(--ink);font-weight:500}
nav a svg{color:var(--secondary)}
nav a .sq{margin:0 4px}
main{display:flex;flex-direction:column}
.top{height:56px;border-bottom:1px solid var(--hairline);background:#fafafa;display:flex;align-items:center;padding:0 32px;gap:12px}
.search{width:280px;height:34px;border:1px solid #e5e5e5;border-radius:8px;background:#fff;display:flex;align-items:center;gap:8px;padding:0 10px;color:var(--muted)}
.top .sp{flex:1}.btn{height:34px;border:1px solid #e5e5e5;border-radius:8px;background:#fff;display:flex;align-items:center;gap:8px;padding:0 10px;font-weight:500}
.page{padding:26px 32px 0}
.head{display:flex;align-items:center;gap:14px;margin-bottom:24px}
.head h1{font-size:22px}
.seg{display:flex;border:1px solid #e5e5e5;border-radius:8px;background:#fff;height:34px;margin-left:10px;font-weight:500}
.seg span{padding:0 14px;display:flex;align-items:center;color:var(--secondary)}.seg span+span{border-left:1px solid #e5e5e5}.seg .on{color:var(--ink);background:#f4f4f4}
.sheetbox{background:#fff;border:1px solid var(--hairline);border-radius:14px;display:grid;grid-template-columns:1fr 392px}
.hero{display:grid;grid-template-columns:464px 1fr;padding:44px 48px 40px 40px;gap:8px 56px;align-items:start}
.figure{grid-row:1 / span 2;align-self:center}
.level .lab{color:var(--muted);margin-bottom:6px}
.level .num{font-size:64px;font-weight:600;letter-spacing:-0.03em;line-height:1}
.xp{margin-top:20px;max-width:560px}
.xp .bar{height:4px;border-radius:2px;background:var(--track);position:relative}.xp .bar i{position:absolute;left:0;top:0;bottom:0;width:78%;background:var(--ink);border-radius:2px}
.xp .t{display:flex;justify-content:space-between;margin-top:10px}
.traits{list-style:none;margin-top:6px;border-top:1px solid var(--hairline)}
.traits li{display:grid;grid-template-columns:10px 84px 1fr auto;gap:12px;align-items:center;height:44px;border-bottom:1px solid var(--soft)}
.traits li:last-child{border-bottom:0}
.traits b{font-weight:500}
.side{border-left:1px solid var(--hairline);padding:44px 40px 36px}
.side h2{font-size:14px;font-weight:400;color:var(--muted);margin-bottom:14px}
.nextst{display:flex;gap:18px;align-items:flex-end;padding-bottom:28px;border-bottom:1px solid var(--hairline);margin-bottom:28px}
.nextst b{font-weight:500;font-size:16px;display:block;margin-bottom:4px}
.hist{list-style:none;display:grid;gap:11px}
.hist li{display:flex;justify-content:space-between}
.hist li span:last-child{color:var(--muted)}
.strip{grid-column:1 / -1;border-top:1px solid var(--hairline);padding:24px 40px 26px}
.strip .t{display:flex;align-items:baseline;gap:12px;margin-bottom:18px}
.strip .t a{margin-left:auto;color:var(--ink);font-weight:500;text-decoration:underline;text-underline-offset:3px}
.blist{display:grid;grid-template-columns:repeat(6,1fr)}
.blist>div{display:flex;gap:14px;align-items:center;padding:0 20px;position:relative}
.blist>div:first-child{padding-left:0}
.blist>div+div::before{content:"";position:absolute;left:0;top:8px;bottom:8px;width:1px;background:var(--hairline)}
.blist b{font-weight:500;display:block}
.cats{display:grid;grid-template-columns:repeat(8,1fr)}
.cats>div{display:flex;gap:12px;align-items:center;padding:0 16px;position:relative}
.cats>div:first-child{padding-left:0}
.cats>div+div::before{content:"";position:absolute;left:0;top:8px;bottom:8px;width:1px;background:var(--hairline)}
.cats b{font-weight:500;display:block}
`;
  const body = `<aside><div class="brand"><i></i>LifeOS</div><nav>
<a>${ICONS.home}Today</a>
<p>Areas</p>${areas.map(([n, c]) => `<a><i class="sq" style="background:${COLORS[c]}"></i>${n}</a>`).join("")}
<p>Milestones</p><a class="on">${ICONS.person}Character</a><a>${ICONS.medal}Achievements</a><a>${ICONS.flag}Records</a>
<p>Others</p><a>${ICONS.book}Style guide</a><a>${ICONS.gear}Settings</a></nav></aside>
<main><div class="top"><div class="search">${ICONS.search}Search anything…</div><span class="sp"></span><span class="muted small">Synced 07:52</span><span class="btn">${ICONS.sync}Sync Garmin</span><span class="btn">${ICONS.help}</span><span class="btn">${ICONS.bell}</span><span class="btn">Loïc ${ICONS.chev}</span></div>
<div class="page"><div class="head"><h1>Character</h1><span class="muted">Milestones</span></div>
<div class="sheetbox">
  <div class="hero">
    <div class="figure">${hero}</div>
    <div class="level"><p class="lab">Stage 4 of 7, gathering fruit</p><p class="num">Level 12</p>
      <div class="xp"><div class="bar"><i></i></div><div class="t"><span>2,340 / 3,000 XP</span><span class="muted">660 XP to level 13</span></div></div></div>
    <ul class="traits">${traits.map(([c, n, s, nx]) => `<li><i class="sq" style="background:${COLORS[c]}"></i><b>${n}</b><span>${s}</span><span class="muted small">${nx}</span></li>`).join("")}</ul>
  </div>
  <div class="side">
    <h2>Next stage</h2>
    <div class="nextst">${next}<div><b>First clothes and a tool</b><span class="muted">at level 16, 11,160 XP from here</span></div></div>
    <h2>Level-ups</h2>
    <ul class="hist"><li><span>Level 12, and stage 4</span><span>Thu 22 Oct</span></li><li><span>Level 11</span><span>Wed 23 Sep</span></li><li><span>Level 10</span><span>Fri 28 Aug</span></li><li><span>Level 9</span><span>Tue 4 Aug</span></li><li><span>Level 8, and stage 3</span><span>Tue 14 Jul</span></li></ul>
  </div>
  <div class="strip"><div class="t"><h2>Latest badges</h2><span class="muted">23 of 104 unlocked</span><a>All achievements</a></div>
    <div class="blist">${badges.map(([c, t, n, tier, d]) => `<div>${img(drawBadge({ category: c, tier: t, dir: "B" }), 2, n)}<p><b>${n}</b><span class="muted small">${tier}, ${d}</span></p></div>`).join("")}</div></div>
  <div class="strip"><div class="t"><h2>By category</h2><span class="muted">the highest tier reached in each</span></div>
    <div class="cats">${byCat.map(([c, t, n, of]) => { const cat = CATEGORIES.find((k) => k.key === c); return `<div>${img(drawBadge({ category: c, tier: t, dir: "B" }), 2, cat.name)}<p><b>${cat.name}</b><span class="muted small">${n} of ${of}</span></p></div>`; }).join("")}</div></div>
</div></div></main>`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Milestones · Character</title><style>${BASE_CSS}${css}</style></head><body>${body}</body></html>`;
}

// ---------------------------------------------------------------- atlases and preview
// One atlas per sprite direction and preset: a row per stage; columns are the
// 8 idle frames, then 8 walk frames for each of the three speeds.
const ATLAS_COLS = IDLE_FRAMES + 3 * WALK_FRAMES;
function atlas(dir, preset) {
  const g = new Grid(ATLAS_COLS * CELL, STAGES.length * CELL);
  STAGES.forEach((_, s) => {
    for (let f = 0; f < IDLE_FRAMES; f++) g.blit(drawCell({ stage: s, dir, cond: PRESETS[preset], frame: f, ground: false }), f * CELL, s * CELL);
    for (let v = 0; v < 3; v++)
      for (let f = 0; f < WALK_FRAMES; f++)
        g.blit(drawCell({ stage: s, dir, anim: "walk", frame: f, speed: v, cond: { ...PRESETS[preset], activity: v }, ground: false }), (IDLE_FRAMES + v * WALK_FRAMES + f) * CELL, s * CELL);
  });
  return g;
}

function preview() {
  const presets = ["bad", "average", "great"];
  const atlases = {};
  for (const d of ["A", "B"]) for (const p of presets) atlases[d + p] = atlas(d, p);
  const scenes = strip(STAGES.map((_, i) => drawScene(i)));
  const AW = ATLAS_COLS * CELL, AH = STAGES.length * CELL;
  const speedOf = { bad: 0, average: 1, great: 2 };
  const atlasCss = Object.entries(atlases)
    .map(([k, g]) => `[data-preset="${k.slice(1)}"] .d${k[0]} .spr{background-image:url(${g.dataURL()})}`)
    .join("\n");
  const walkCss = [0, 1, 2]
    .map((v) => {
      const from = (IDLE_FRAMES + v * WALK_FRAMES) * CELL, to = from + WALK_FRAMES * CELL;
      const cycle = WALK_MS[v] * WALK_FRAMES;
      const pxPerSec = (STAGES[6].step[v] * 4 * 3 * 1000) / cycle; // at 3x
      return `@keyframes w${v}{from{background-position-x:calc(-${from}px*var(--s))}to{background-position-x:calc(-${to}px*var(--s))}}
.w${v}{background-position-x:calc(-${from + 2 * CELL}px*var(--s))}
.lane .m${v}{--dur:${(760 / pxPerSec).toFixed(1)}s}
@media (prefers-reduced-motion:no-preference){.w${v}{animation:w${v} ${cycle}ms steps(${WALK_FRAMES}) infinite}}`;
    })
    .join("\n");
  const presetWalk = presets.map((p) => `[data-preset="${p}"] .wp{background-position-x:calc(-${(IDLE_FRAMES + speedOf[p] * WALK_FRAMES + 2) * CELL}px*var(--s))}
@media (prefers-reduced-motion:no-preference){[data-preset="${p}"] .wp{animation:w${speedOf[p]} ${WALK_MS[speedOf[p]] * WALK_FRAMES}ms steps(${WALK_FRAMES}) infinite}}`).join("\n");

  const spr = (row, cls, s) => `<i class="spr ${cls}" style="--row:${row};--s:${s}"></i>`;
  const tile = (dir, row, cls, s) =>
    dir === "C"
      ? `<span class="scene" style="--row:${row};--s:${s}">${spr(row, cls, s)}</span>`
      : `<span class="plain" style="--s:${s}">${spr(row, cls, s)}</span>`;
  const section = (dir) => {
    const D = DIRS[dir];
    const s = dir === "C" ? 3 : 4;
    const idle = STAGES.map((S, i) => `<figure>${tile(dir, i, "idle", s)}<figcaption>${i + 1}. ${S.name}</figcaption></figure>`).join("");
    const walk = STAGES.map((S, i) => `<figure>${tile(dir, i, "wp", 2)}</figure>`).join("");
    const lanes = ["Slow, out of shape", "Normal", "Brisk"]
      .map((n, v) => `<div class="lane"><span class="ln">${n}<br><small>${WALK_MS[v]} ms a frame</small></span><div class="track" style="--s:3"><span class="mover m${v}"><span class="bare">${spr(6, "w" + v, 3)}</span></span></div></div>`)
      .join("");
    return `<section class="d${D.sprite} dir${dir}"><h2>Direction ${dir} — ${D.name}</h2><p class="muted">${D.line}</p>
<h3>Idle: breathing every 1.6 s, one blink per loop</h3><div class="rowf">${idle}</div>
<h3>Walk, every stage at the speed of the chosen month (2&times;)</h3><div class="rowf small">${walk}</div>
<h3>Walk, stage 7 at the three speeds (3&times;)</h3>${lanes}</section>`;
  };

  return `<!doctype html><html lang="en" data-preset="average"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>LifeOS · Character, pixel art · motion preview</title><style>${BASE_CSS}
body{padding:32px 40px 80px;max-width:1640px;margin:0 auto}
h1{margin-bottom:6px}h2{font-size:18px;margin-bottom:4px}
h3{font-size:13px;font-weight:500;color:var(--muted);margin:26px 0 12px}
section{padding:36px 0 8px;border-top:1px solid var(--hairline);margin-top:36px}
.bar+section{border-top:0;margin-top:0}
.bar{position:sticky;top:0;background:#fff;padding:14px 0;display:flex;gap:16px;align-items:center;z-index:5;border-bottom:1px solid var(--hairline);margin-top:18px}
.seg{display:inline-flex;border:1px solid #e5e5e5;border-radius:8px;overflow:hidden}
.seg button{font:inherit;font-weight:500;height:34px;padding:0 14px;border:0;background:#fff;color:var(--secondary);cursor:pointer}
.seg button+button{border-left:1px solid #e5e5e5}
.seg button[aria-pressed="true"]{background:var(--ink);color:#fff}
.seg button:focus-visible{outline:2px solid var(--ink);outline-offset:2px}
.rowf{display:flex;flex-wrap:wrap;gap:20px 24px}
figure{display:block}figcaption{font-size:13px;margin-top:8px;max-width:192px}
.spr{display:block;width:calc(${CELL}px*var(--s));height:calc(${CELL}px*var(--s));background-repeat:no-repeat;background-size:calc(${AW}px*var(--s)) calc(${AH}px*var(--s));background-position-y:calc(-${CELL}px*var(--row)*var(--s));background-position-x:0;image-rendering:pixelated;position:relative}
.plain{display:block;position:relative}
.plain::before{content:"";position:absolute;left:0;right:0;top:calc(${GROUND_Y}px*var(--s));height:calc(1px*var(--s));background:${COLORS.ground}}
.scene{display:block;width:calc(${SCENE_W}px*var(--s));height:calc(${SCENE_H}px*var(--s));background:url(${scenes.dataURL()}) no-repeat;background-size:calc(${SCENE_W * STAGES.length}px*var(--s)) calc(${SCENE_H}px*var(--s));background-position:calc(-${SCENE_W}px*var(--row)*var(--s)) 0;image-rendering:pixelated;padding-left:calc(${SCENE_DX}px*var(--s))}
${atlasCss}
@keyframes idle{from{background-position-x:0}to{background-position-x:calc(-${IDLE_FRAMES * CELL}px*var(--s))}}
@keyframes cross{from{transform:translateX(0)}to{transform:translateX(760px)}}
${walkCss}
${presetWalk}
.lane{display:flex;align-items:center;gap:20px;margin-bottom:6px}
.ln{width:150px;font-weight:500}.ln small{font-weight:400;color:var(--muted);font-size:13px}
.track{width:904px;overflow:hidden;position:relative}
.track::before{content:"";position:absolute;left:0;right:0;top:calc(${GROUND_Y}px*var(--s));height:calc(1px*var(--s));background:${COLORS.ground}}
.bare{display:block;position:relative}
.mover{display:block;width:144px}
@media (prefers-reduced-motion:no-preference){
  .idle{animation:idle ${IDLE_FRAMES * 400}ms steps(${IDLE_FRAMES}) infinite}
  .mover{animation:cross var(--dur) linear infinite}
}
.note{max-width:74ch;margin-top:8px}
</style></head><body>
<h1>Character, pixel art — motion preview</h1>
<p class="muted note">Design exploration 04. Three directions, each with its idle loop and its walk. Everything on this page is inline: sprite sheets as images, CSS <code>steps()</code> for the frames, no library and no network request. With reduced motion switched on in the system, every sprite rests on a single frame.</p>
<div class="bar"><span class="muted">Show</span><div class="seg" role="group" aria-label="Month">
<button type="button" data-p="bad" aria-pressed="false">A bad month</button><button type="button" data-p="average" aria-pressed="true">An average month</button><button type="button" data-p="great" aria-pressed="false">A great month</button></div>
<span class="muted small">The month changes the six traits; the stage does not change.</span></div>
${section("A")}${section("B")}${section("C")}
<script>
for (const b of document.querySelectorAll(".seg button")) b.addEventListener("click", () => {
  document.documentElement.dataset.preset = b.dataset.p;
  for (const o of document.querySelectorAll(".seg button")) o.setAttribute("aria-pressed", String(o === b));
});
</script></body></html>`;
}

// ---------------------------------------------------------------- write
const pages = {
  "direction-a": [directionSheet("A"), 1600, 1000],
  "direction-b": [directionSheet("B"), 1600, 1000],
  "direction-c": [directionSheet("C"), 1600, 1000],
  "conditions-a": [conditionsSheet("A"), 1600, 1000],
  "conditions-b": [conditionsSheet("B"), 1600, 1000],
  "conditions-c": [conditionsSheet("C"), 1600, 1000],
  "walk-b": [walkSheet("B"), 1600, 1000],
  "badges-a": [badgeSheet("A"), 1600, 1000],
  "badges-b": [badgeSheet("B"), 1600, 1000],
  "badges-c": [badgeSheet("C"), 1600, 1000],
  "in-context": [inContext(), 1920, 1080],
};
const jobs = [];
for (const [name, [html, w, h]] of Object.entries(pages)) {
  const file = path.join(work, name + ".html");
  fs.writeFileSync(file, html);
  jobs.push({ url: pathToFileURL(file).href, out: path.join(outDir, name + ".png"), w, h, dsf: 1, reducedMotion: true });
}
fs.writeFileSync(path.join(work, "jobs.json"), JSON.stringify(jobs, null, 2));
const previewHtml = preview();
fs.writeFileSync(path.join(outDir, "preview.html"), previewHtml);

const spritesAt = process.argv.indexOf("--sprites");
if (spritesAt > 0) {
  const dir = path.resolve(process.argv[spritesAt + 1]);
  fs.mkdirSync(dir, { recursive: true });
  for (const d of ["A", "B"]) for (const p of ["bad", "average", "great"]) fs.writeFileSync(path.join(dir, `atlas-${d.toLowerCase()}-${p}.png`), atlas(d, p).toPNG());
  fs.writeFileSync(path.join(dir, "scenes.png"), strip(STAGES.map((_, i) => drawScene(i))).toPNG());
}

console.log(`pages: ${jobs.length} in ${work}`);
console.log(`preview.html: ${(previewHtml.length / 1024).toFixed(0)} KB`);
console.log(`atlas: ${ATLAS_COLS} x ${STAGES.length} cells of ${CELL} px, ${ATLAS_COLS * CELL} x ${STAGES.length * CELL} px`);
