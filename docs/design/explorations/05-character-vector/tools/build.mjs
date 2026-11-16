// Builds the sheets of exploration 05 as HTML pages, and preview.html.
// Usage: node build.mjs <work-dir> [--layers <dir>] [--use <dir>]
//   <work-dir>      receives the pages to screenshot and jobs.json for shoot.mjs
//   preview.html    is written next to this folder (the exploration directory).
//   --layers <dir>  also writes every generated layer as <dir>/<A|B|C>/<layer>/<variant>.svg
//   --use <dir>     draws with the files found in <dir>/<layer>/<variant>.svg in place of the generated layers
// The badges of the mock page are those of exploration 04, drawn by its tools.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { figureSVG as drawFigure, layerSVG, listLayers } from "./figure.mjs";
import { ANIM_CSS, STYLES } from "./style.mjs";
import { MOODS, OUTFITS, PRESETS, buildCharacter, moodOf } from "./character.mjs";
import { SCENES, buildScene } from "./scenes.mjs";
import { AREAS, MAX_LEVEL, SKIN_TONES, STAGE_LEVELS, WINDOWS, mixHex, palette } from "./palette.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(here, "..");
const work = path.resolve(process.argv[2] ?? path.join(outDir, ".work"));
fs.mkdirSync(work, { recursive: true });
// The recommended direction, used by expressions, colour-progress and in-context.
const REC = "C";

// ---------------------------------------------------------------- the asset contract, both ways
const arg = (name) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : null; };
// Reading: any file found replaces the generated layer of the same key.
const replacements = {};
if (arg("--use")) {
  const root = path.resolve(arg("--use"));
  for (const layer of fs.readdirSync(root, { withFileTypes: true })) {
    if (!layer.isDirectory()) continue;
    for (const f of fs.readdirSync(path.join(root, layer.name))) {
      if (!f.endsWith(".svg")) continue;
      const svg = fs.readFileSync(path.join(root, layer.name, f), "utf8");
      replacements[`${layer.name}/${f.slice(0, -4)}`] = svg.replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");
    }
  }
  console.log(`using ${Object.keys(replacements).length} hand-drawn layers: ${Object.keys(replacements).join(", ")}`);
}
const figureSVG = (o) => drawFigure({ ...o, layers: Object.keys(replacements).length ? replacements : undefined });
// Writing: every layer the generator can draw, one file per variant.
if (arg("--layers")) {
  const root = path.resolve(arg("--layers"));
  const seen = new Map();
  for (let stage = 0; stage < 6; stage++) {
    for (const e of listLayers([buildScene(stage)])) seen.set(e.key, e);
    for (let sleep = 0; sleep < 3; sleep++) for (let weight = 0; weight < 3; weight++) for (let activity = 0; activity < 3; activity++) for (let social = 0; social < 3; social++) for (let gym = 0; gym < 3; gym++) for (let learning = 0; learning < 2; learning++)
      for (const e of listLayers([buildCharacter({ stage, cond: { sleep, weight, activity, social, gym, learning } })])) if (!seen.has(e.key)) seen.set(e.key, e);
  }
  for (const [k, e] of seen) if (!e.items.length) seen.delete(k);
  for (const dir of ["A", "B", "C"]) for (const e of seen.values()) {
    const file = path.join(root, dir, e.key + ".svg");
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, layerSVG(e, dir));
  }
  const per = {};
  for (const e of seen.values()) per[e.layer] = (per[e.layer] ?? 0) + 1;
  console.log(`layers: ${seen.size} files per direction`, per);
}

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
svg.lc{display:block;border-radius:8px}
.sq{display:inline-block;width:10px;height:10px;border-radius:3px;flex:none}
h1{font-size:22px;font-weight:600;letter-spacing:-0.01em}
h2{font-size:16px;font-weight:600}
.muted{color:var(--muted)}
.small{font-size:13px}
${ANIM_CSS}`;

const LEVELS = STAGE_LEVELS.map((from, i) => (i === STAGE_LEVELS.length - 1 ? `Level ${from} and up` : `Levels ${from} to ${STAGE_LEVELS[i + 1] - 1}`));
const AREA_PLACES = [["sleep", "Sleep", "under the eyes"], ["body", "Body", "hem or belt, at the waist"], ["activity", "Activity", "laces, and the sole of running shoes"], ["social", "Social", "collar"], ["gym", "Gym", "wristband"], ["learning", "Learning", "glasses"]];
const NEUTRAL = { sleep: 1, weight: 1, activity: 1, social: 1, gym: 1, learning: 0 };
const BODY_CROP = [92, 50, 186, 465], FACE_CROP = [136, 56, 104, 112];

function sheet(title, sub, right, body, css = "", w = 1600, h = 1000) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${title}</title><style>${BASE_CSS}
body{width:${w}px;height:${h}px;overflow:hidden;padding:28px 32px}
header{display:flex;align-items:baseline;gap:18px;margin-bottom:22px}
header .sub{color:var(--muted)}
header .right{margin-left:auto;color:var(--muted);font-size:13px}
.cap{margin-top:8px;font-size:13px;line-height:1.35}
.cap b{font-weight:500;display:block;font-size:14px}
.label{font-size:13px;color:var(--muted);margin-bottom:10px}
.row{display:flex}
.bare svg.lc{border:1px solid var(--hairline)}
${css}</style></head><body><header><h1>${title}</h1><p class="sub">${sub}</p><p class="right">${right}</p></header>${body}</body></html>`;
}
const fig = (svg, title, sub = "", cls = "") => `<figure${cls ? ` class="${cls}"` : ""}>${svg}<figcaption class="cap">${title ? `<b>${title}</b>` : ""}${sub ? `<span class="muted">${sub}</span>` : ""}</figcaption></figure>`;

// ---------------------------------------------------------------- direction sheets
const inLayer = (...names) => (it, p) => it.t !== "a" && names.some((n) => p.includes(n));
const PARTS = [
  ["Scene", "one per stage", { man: false }],
  ["Legs, shoes", "per weight and stage", { scene: false, keep: inLayer("lower") }],
  ["Torso", "per weight, gym and stage", { scene: false, keep: inLayer("torso", "neck", "collar", "top-back") }],
  ["Arms", "per gym and sleeve", { scene: false, keep: inLayer("arm-near", "arm-far") }],
  ["Head, hair", "per weight and stage", { scene: false, keep: (it, p) => it.t !== "a" && p.includes("head") && !p.includes("face") }],
  ["Face", "per mood, sleep, gaze", { scene: false, keep: inLayer("face") }],
  ["Area marks", "always these six places", { scene: false, keep: (it) => it.t === "a" }],
];
const RAMP_ROWS = [["skin", "Skin"], ["hair", "Hair"], ["top", "Top"], ["bottom", "Trousers"], ["shoe", "Shoes"], ["wood", "Wood"], ["plant", "Plants"], ["wall", "Wall"], ["floor", "Floor"]];

function directionSheet(dir) {
  const D = STYLES[dir];
  const stages = STAGE_LEVELS.map((lv, s) => fig(figureSVG({ dir, level: lv, cond: PRESETS.average, width: 250, height: 375 }), `${s + 1}. ${SCENES[s].name}`, `${LEVELS[s]} · ${OUTFITS[s].name.toLowerCase()}`)).join("");
  const small = (preset) => STAGE_LEVELS.map((lv) => figureSVG({ dir, level: lv, cond: PRESETS[preset], width: 100, height: 150 })).join("");
  const parts = PARTS.map(([t, s, o]) => fig(figureSVG({ dir, level: 13, cond: { ...PRESETS.average, sleep: 0 }, width: 100, height: 150, ...o }), t, s)).join("");
  const ramps = RAMP_ROWS.map(([m, name]) => `<tr><th>${name}</th>${STAGE_LEVELS.map((lv, s) => `<td><i style="background:${palette({ dir, stage: s, level: lv })[m]}"></i></td>`).join("")}</tr>`).join("");
  const areas = AREA_PLACES.map(([k, n, p]) => `<li><i class="sq" style="background:${AREAS[k]}"></i><b>${n}</b><span class="muted">${p}</span></li>`).join("");
  const css = `
.stages{gap:7px}.stages figure{width:250px}
.lower{display:grid;grid-template-columns:636px 1fr;gap:40px;margin-top:22px}
.smallrow{display:flex;gap:7px;margin-bottom:12px}
.parts{display:flex;gap:10px}.parts figure{width:100px}.parts svg.lc{border:1px solid var(--hairline)}
.parts .cap b{font-size:13px}.parts .cap{font-size:12px}
.pal{display:flex;gap:44px;margin-top:16px}
table{border-collapse:collapse;font-size:12px}th{font-weight:400;color:var(--muted);text-align:left;padding-right:12px}
td{padding:0 2px 2px 0;line-height:1}th{line-height:1}td i{display:block;width:30px;height:11px;border-radius:2px;border:1px solid rgba(0,0,0,.06)}
thead td{font-size:11px;color:var(--muted);text-align:center;padding-bottom:3px}
.areas{list-style:none;display:grid;gap:5px;font-size:13px;align-content:start}.areas li{display:flex;gap:8px;align-items:center}.areas b{font-weight:500;width:62px}
`;
  const body = `<div class="row stages">${stages}</div>
<div class="lower"><div><p class="label">At 120 px, a bad month on every stage</p><div class="smallrow">${small("bad")}</div><p class="label">At 120 px, a great month on every stage</p><div class="smallrow">${small("great")}</div></div>
<div><p class="label">One picture, layer by layer (stage 4, an average month after bad nights)</p><div class="parts">${parts}</div>
<div class="pal"><div><p class="label">Materials at the first level of each stage</p><table><thead><tr><td></td>${STAGE_LEVELS.map((l) => `<td>${l}</td>`).join("")}</tr></thead>${ramps}</table></div>
<div><p class="label">Area colours, one place each</p><ul class="areas">${areas}</ul></div></div></div></div>`;
  return sheet(`Direction ${dir} — ${D.name}`, D.line, "LifeOS · Character · the six stages at 300 px, an average month", body, css);
}

// ---------------------------------------------------------------- conditions sheets
const TRAIT_TEXT = {
  sleep: [["Heavy shadows, heavy lids", "under 6 h a night"], ["Light shadows", "6 h to 6 h 59"], ["None", "7 h or more"]],
  weight: [["Heavier", "under a third of the plan"], ["Middle", "a third to two thirds"], ["Leaner", "two thirds or more"]],
  gym: [["Soft", "under 1 workout a week"], ["Taking shape", "1 to 2.4 a week"], ["Toned", "2.5 or more"]],
  social: [["Closed, eyes down", "under 0.5 outing a week"], ["Neutral, looking ahead", "0.5 to 1.4"], ["Open, eye contact", "1.5 or more"]],
  activity: [["Slow sway and a sigh", "5.6 s a breath · under 5 km"], ["Steady", "4 s · 5 to 15 km a week"], ["Light bounce, running shoes", "2.8 s · 15 km or more"]],
  learning: [["No glasses", "under 2 days a week"], ["Glasses", "2 days or more"]],
};
function conditionsSheet(dir) {
  const D = STYLES[dir], stage = 2, level = 12;
  const combos = [["bad", "A bad month"], ["average", "An average month"], ["great", "A great month"]]
    .map(([k, n]) => fig(figureSVG({ dir, stage, level, cond: PRESETS[k], width: 250, height: 375 }), n, `mood: ${MOODS[moodOf(PRESETS[k])]}`)).join("");
  const faces = (trait) => TRAIT_TEXT[trait].map(([t, s], v) => fig(figureSVG({ dir, stage, level, cond: { ...NEUTRAL, [trait]: v }, mood: 1, scene: false, crop: FACE_CROP, width: 150, height: 162 }), t, s)).join("");
  const bodies = (trait) => TRAIT_TEXT[trait].map(([t, s], v) => fig(figureSVG({ dir, stage, level, cond: { ...NEUTRAL, [trait]: v }, mood: 1, scene: false, crop: BODY_CROP, width: 110, height: 275 }), t, s)).join("");
  const block = (k, name, inner, cls = "") => `<div class="block ${cls}"><p class="label"><i class="sq" style="background:${AREAS[k]}"></i>${name}</p><div class="row tri">${inner}</div></div>`;
  const css = `
.top{display:grid;grid-template-columns:auto 1fr;gap:44px}
.combos{gap:7px}.combos figure{width:250px}
.label{display:flex;align-items:center;gap:8px;color:var(--ink);font-weight:500;font-size:14px}
.tri{gap:10px}.tri figure{width:150px}.tri svg.lc{border:1px solid var(--hairline)}
.faces{display:grid;gap:14px;align-content:start}
.bottom{display:flex;gap:26px;margin-top:20px}
.bottom .tri figure{width:110px}.bottom .cap{font-size:12px}.bottom .cap b{font-size:13px}
.two{display:flex;gap:36px}.note{max-width:260px;font-size:13px;color:var(--muted);align-self:center}
`;
  const body = `<div class="top"><div class="row combos">${combos}</div>
<div class="faces">${block("sleep", "Sleep", faces("sleep"))}<div class="two">${block("learning", "Learning", faces("learning"))}<p class="note">In the trait rows only one trait moves; the others stay in the middle, without glasses, and the mood is held at neutral. In the three months on the left the mood follows the average of the six traits.</p></div></div></div>
<div class="bottom">${block("body", "Weight", bodies("weight"))}${block("gym", "Gym", bodies("gym"))}${block("social", "Social", bodies("social"))}${block("activity", "Activity", bodies("activity"))}</div>`;
  return sheet(`Conditions ${dir} — ${D.name}`, "Stage 3, level 12. Every trait from worst to best, and three whole months.", "LifeOS · Character · traits come from the last weeks and can go back", body, css);
}

// ---------------------------------------------------------------- expressions
function expressionsSheet() {
  const dir = REC, stage = 2, level = 12;
  const sleepNames = ["Heavy shadows and heavy lids", "Light shadows", "Rested"];
  const face = (o, w = 276, h = 297) => figureSVG({ dir, stage, level, scene: false, crop: FACE_CROP, width: w, height: h, ...o });
  const rows = [0, 1, 2].map((sl) => `<p class="label">${sleepNames[sl]}</p><div class="row grid">${MOODS.map((m, i) => face({ cond: { ...NEUTRAL, sleep: sl }, mood: i })).join("")}</div>`).join("");
  const gaze = [["Eyes down", "Social, worst"], ["Looking ahead", "Social, middle"], ["Eye contact", "Social, best"]].map(([t, s], v) => fig(face({ cond: { ...NEUTRAL, sleep: 2, social: v }, mood: 1 }, 116, 125), t, s)).join("");
  const glasses = [["Glasses", "Learning, on"], ["Glasses, heavy shadows", "the frame crosses the shadow"]].map(([t, s], v) => fig(face({ cond: { ...NEUTRAL, sleep: v ? 0 : 2, learning: 1 }, mood: v ? 0 : 2 }, 116, 125), t, s)).join("");
  const css = `
.wrap{display:grid;grid-template-columns:1140px 1fr;gap:36px}
.grid{gap:12px;margin-bottom:10px}.grid svg.lc,.side svg.lc{border:1px solid var(--hairline)}
.heads{display:grid;grid-template-columns:repeat(4,276px);gap:12px;font-weight:500;margin-bottom:8px}.wrap .label{margin-bottom:6px}
.side .row{gap:8px;margin-bottom:22px}.side figure{width:116px}.side .cap{font-size:12px}.side .cap b{font-size:13px}
.side p.t{font-size:13px;color:var(--muted);margin-bottom:10px}
.rule{font-size:13px;color:var(--muted);line-height:1.5}
.rule b{color:var(--ink);font-weight:500}
`;
  const body = `<div class="wrap"><div><div class="heads">${MOODS.map((m) => `<span>${m[0].toUpperCase() + m.slice(1)}</span>`).join("")}</div>${rows}</div>
<div class="side"><p class="t">Gaze, from Social (at 1.2×)</p><div class="row">${gaze}</div><p class="t">Glasses, from Learning</p><div class="row">${glasses}</div>
<p class="rule"><b>Mood</b> is the average of the six traits. It moves the brows and the mouth. <b>Sleep</b> moves the lids and paints the shadows. <b>Social</b> moves the irises and the head. The lid takes the lowest of the three, so a tired face with heavy lids is drawn once, not twice.</p></div></div>`;
  return sheet(`Expressions — direction ${dir}`, "The face at 3× its size on the page: four moods across, three sleep states down.", "LifeOS · Character · face parts are separate layers", body, css, 1600, 1140);
}

// ---------------------------------------------------------------- colour progress
function colourSheet() {
  const dir = REC, stage = 3;
  const notes = ["Grey, a first trace of warmth in the skin; the six area marks apart", "Skin warming, first colour in the hair", "Skin and hair at full colour, the shirt half way", "Clothes at full colour; plants and wood begin", "Plants and furniture full; floor and walls begin", "Full colour"];
  const figs = STAGE_LEVELS.map((lv, i) => fig(figureSVG({ dir, stage, colourLevel: lv, level: lv, cond: PRESETS.average, width: 250, height: 375 }), `Level ${lv}`, notes[i])).join("");
  const rows = [["skin", "Skin"], ["hair", "Hair"], ["top", "Top"], ["bottom", "Trousers"], ["shoe", "Shoes"], ["plant", "Plants"], ["wood", "Wood"], ["fab", "Fabric"], ["floor", "Floor"], ["wall", "Walls"], ["sky", "Sky, glass"]];
  const cells = rows.map(([m, n]) => `<tr><th>${n}</th>${Array.from({ length: MAX_LEVEL }, (_, i) => `<td><i style="background:${palette({ dir, stage, level: i + 1 })[m]}"></i></td>`).join("")}<td class="w">${WINDOWS[m][0]} to ${WINDOWS[m][1]}</td></tr>`).join("");
  const tones = Object.entries(SKIN_TONES).map(([k, hex]) => `<tr><th>${k}</th>${[0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => `<td><i style="background:${mixHex("#c9c5c1", hex, t)}"></i></td>`).join("")}</tr>`).join("");
  const css = `
.figs{gap:7px}.figs figure{width:250px}
.lower{display:flex;gap:56px;margin-top:22px}
table{border-collapse:collapse;font-size:12px}th{font-weight:400;color:var(--muted);text-align:left;padding-right:12px;white-space:nowrap}
td{padding:0 2px 2px 0}td i{display:block;width:26px;height:13px;border-radius:2px;border:1px solid rgba(0,0,0,.06)}
td.w{color:var(--muted);padding-left:10px;white-space:nowrap}
thead td{font-size:11px;color:var(--muted);text-align:center;padding-bottom:3px}
.tones td i{width:34px;height:20px}
.note{font-size:13px;color:var(--muted);max-width:330px;line-height:1.5;margin-top:14px}
`;
  const body = `<div class="row figs">${figs}</div>
<div class="lower"><div><p class="label">Each material at every level, and the levels between which its colour arrives</p><table><thead><tr><td></td>${Array.from({ length: MAX_LEVEL }, (_, i) => `<td>${i + 1}</td>`).join("")}<td></td></tr></thead>${cells}</table></div>
<div><p class="label">Skin: from grey to five end tones</p><table class="tones">${tones}</table><p class="note">The grey end is the same for everyone. The end tone is one setting; "default" is the one drawn here.</p></div></div>`;
  return sheet(`Colour as progress — direction ${dir}`, "The same man, pose and room at six levels. Colour is earned with the levels and never lost.", "LifeOS · Character · the first level of each stage", body, css, 1600, 860);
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
  chev: icon('<path d="m8 10 4 4 4-4"/>'),
};

async function inContext() {
  const { drawBadge, CATEGORIES } = await import(pathToFileURL(path.resolve(here, "../../04-character-pixel/tools/badges.mjs")));
  const badge = (o, scale, alt) => { const g = drawBadge(o); return `<img alt="${alt}" src="${g.dataURL()}" width="${g.w * scale}" height="${g.h * scale}" style="image-rendering:pixelated;display:block">`; };
  const dir = REC, level = 12;
  const cond = { sleep: 1, weight: 1, activity: 2, social: 2, gym: 1, learning: 1 };
  const hero = figureSVG({ dir, level, cond, width: 324, height: 486 });
  const next = figureSVG({ dir, stage: 3, level: 13, colourLevel: 1, cond, width: 96, height: 144, cls: "next" });
  const areas = [["Body", "body"], ["Sleep", "sleep"], ["Activity", "activity"], ["Heart", "heart"], ["Drinks", "drinks"], ["Social", "social"], ["Learning", "learning"], ["Gym", "gym"]];
  const traits = [
    ["sleep", "Sleep", "light shadows, 6 h 40 average", "gone from 7 h"],
    ["body", "Weight", "middle build, 10.5 of 31.5 kg lost", "leaner from 21 kg lost"],
    ["activity", "Activity", "light bounce and running shoes, 19 km a week", "holds above 15 km"],
    ["social", "Social", "open stance and eye contact, 2 outings a week", "holds above 1.5 a week"],
    ["gym", "Gym", "arms taking shape, 2 sessions a week", "toned from 2.5 a week"],
    ["learning", "Learning", "glasses on, 4 episodes and 60 pages a week", "on from 2 days a week"],
  ];
  const badges = [["running", 1, "Longest run, 10 km", "Silver", "Sun 15 Nov"], ["weight", 2, "10 kg lost", "Gold", "Thu 12 Nov"], ["drinks", 1, "15 days alcohol-free", "Silver", "Mon 9 Nov"], ["gym", 1, "12 sessions in 30 days", "Silver", "Sat 7 Nov"], ["logging", 2, "30 days logged in a row", "Gold", "Wed 28 Oct"], ["sleep", 0, "7 nights of 7 h", "Bronze", "Sun 25 Oct"]];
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
.page{padding:22px 32px 0}
.head{display:flex;align-items:center;gap:14px;margin-bottom:18px}
.sheetbox{background:#fff;border:1px solid var(--hairline);border-radius:14px;display:grid;grid-template-columns:1fr 392px}
.hero{display:grid;grid-template-columns:324px 1fr;padding:24px 48px 24px 40px;gap:8px 56px;align-items:start}
.figure{grid-row:1 / span 2;align-self:center}
.figure svg.lc{border-radius:10px}
.level{padding-top:20px}
.level .lab{color:var(--muted);margin-bottom:6px}
.level .num{font-size:64px;font-weight:600;letter-spacing:-0.03em;line-height:1}
.xp{margin-top:20px;max-width:560px}
.xp .bar{height:4px;border-radius:2px;background:var(--track);position:relative}.xp .bar i{position:absolute;left:0;top:0;bottom:0;width:78%;background:var(--ink);border-radius:2px}
.xp .t{display:flex;justify-content:space-between;margin-top:10px}
.mood{margin-top:16px;color:var(--muted)}.mood b{color:var(--ink);font-weight:500}
.traits{list-style:none;margin-top:2px;border-top:1px solid var(--hairline)}
.traits li{display:grid;grid-template-columns:10px 84px 1fr auto;gap:12px;align-items:center;height:44px;border-bottom:1px solid var(--soft)}
.traits li:last-child{border-bottom:0}
.traits b{font-weight:500}
.side{border-left:1px solid var(--hairline);padding:44px 40px 30px}
.side h2{font-size:14px;font-weight:400;color:var(--muted);margin-bottom:14px}
.nextst{display:flex;gap:18px;align-items:flex-end;padding-bottom:26px;border-bottom:1px solid var(--hairline);margin-bottom:26px}
.nextst b{font-weight:500;font-size:16px;display:block;margin-bottom:4px}
.next{opacity:.62}
.hist{list-style:none;display:grid;gap:12px}
.hist li{display:grid;grid-template-columns:1fr auto;gap:2px 12px}
.hist li span:nth-child(2){color:var(--muted)}
.hist li em{font-style:normal;color:var(--muted);font-size:13px;grid-column:1 / -1}
.strip{grid-column:1 / -1;border-top:1px solid var(--hairline);padding:20px 40px 22px}
.strip .t{display:flex;align-items:baseline;gap:12px;margin-bottom:14px}
.strip .t a{margin-left:auto;color:var(--ink);font-weight:500;text-decoration:underline;text-underline-offset:3px}
.blist{display:grid;grid-template-columns:repeat(6,1fr)}
.blist>div,.cats>div{display:flex;gap:14px;align-items:center;padding:0 20px;position:relative}
.blist>div:first-child,.cats>div:first-child{padding-left:0}
.blist>div+div::before,.cats>div+div::before{content:"";position:absolute;left:0;top:8px;bottom:8px;width:1px;background:var(--hairline)}
.blist b,.cats b{font-weight:500;display:block}
.cats{display:grid;grid-template-columns:repeat(8,1fr)}.cats>div{gap:12px;padding:0 16px}
`;
  const body = `<aside><div class="brand"><i></i>LifeOS</div><nav>
<a>${ICONS.home}Today</a>
<p>Areas</p>${areas.map(([n, c]) => `<a><i class="sq" style="background:${AREAS[c]}"></i>${n}</a>`).join("")}
<p>Milestones</p><a class="on">${ICONS.person}Character</a><a>${ICONS.medal}Achievements</a><a>${ICONS.flag}Records</a>
<p>Others</p><a>${ICONS.book}Style guide</a><a>${ICONS.gear}Settings</a></nav></aside>
<main><div class="top"><div class="search">${ICONS.search}Search anything…</div><span class="sp"></span><span class="muted small">Synced 07:52</span><span class="btn">${ICONS.sync}Sync Garmin</span><span class="btn">${ICONS.help}</span><span class="btn">${ICONS.bell}</span><span class="btn">Loïc ${ICONS.chev}</span></div>
<div class="page"><div class="head"><h1>Character</h1><span class="muted">Milestones</span></div>
<div class="sheetbox">
  <div class="hero">
    <div class="figure">${hero}</div>
    <div class="level"><p class="lab">Stage 3 of 6, a studio with plants</p><p class="num">Level 12</p>
      <div class="xp"><div class="bar"><i></i></div><div class="t"><span>2,340 / 3,000 XP</span><span class="muted">660 XP to level 13</span></div></div>
      <p class="mood">He looks <b>content</b>: three of his six traits are at their best this month.</p></div>
    <ul class="traits">${traits.map(([c, n, s, nx]) => `<li><i class="sq" style="background:${AREAS[c]}"></i><b>${n}</b><span>${s}</span><span class="muted small">${nx}</span></li>`).join("")}</ul>
  </div>
  <div class="side">
    <h2>Next stage</h2>
    <div class="nextst">${next}<div><b>A home office</b><span class="muted">at level 13, 660 XP from here</span></div></div>
    <h2>Level-ups</h2>
    <ul class="hist"><li><span>Level 12</span><span>Thu 22 Oct</span><em>his T-shirt reached full colour</em></li><li><span>Level 11</span><span>Wed 23 Sep</span><em>first colour in the wood</em></li><li><span>Level 10</span><span>Fri 28 Aug</span><em>first colour in the plants</em></li><li><span>Level 9</span><span>Tue 4 Aug</span></li><li><span>Level 8, and stage 3</span><span>Tue 14 Jul</span><em>the studio; his skin at full colour</em></li></ul>
  </div>
  <div class="strip"><div class="t"><h2>Latest badges</h2><span class="muted">23 of 104 unlocked</span><a>All achievements</a></div>
    <div class="blist">${badges.map(([c, t, n, tier, d]) => `<div>${badge({ category: c, tier: t, dir: "B" }, 2, n)}<p><b>${n}</b><span class="muted small">${tier}, ${d}</span></p></div>`).join("")}</div></div>
  <div class="strip"><div class="t"><h2>By category</h2><span class="muted">the highest tier reached in each</span></div>
    <div class="cats">${byCat.map(([c, t, n, of]) => { const cat = CATEGORIES.find((k) => k.key === c); return `<div>${badge({ category: c, tier: t, dir: "B" }, 2, cat.name)}<p><b>${cat.name}</b><span class="muted small">${n} of ${of}</span></p></div>`; }).join("")}</div></div>
</div></div></main>`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Milestones · Character</title><style>${BASE_CSS}${css}</style></head><body>${body}</body></html>`;
}

// ---------------------------------------------------------------- preview
// The generator itself is inlined, so the page draws any state on demand.
function bundle() {
  return ["geom", "palette", "style", "character", "scenes", "figure"]
    .map((m) => fs.readFileSync(path.join(here, m + ".mjs"), "utf8").replace(/^import [^;]+;\s*$/gm, "").replace(/^export /gm, ""))
    .join("\n");
}
function preview() {
  const css = `
body{padding:28px 32px 56px;max-width:1240px;margin:0 auto}
header{display:flex;align-items:baseline;gap:18px;margin-bottom:8px;flex-wrap:wrap}
header p{color:var(--muted)}
.bar{position:sticky;top:0;background:#fff;z-index:2;display:flex;flex-wrap:wrap;gap:14px 28px;align-items:center;padding:14px 0;border-bottom:1px solid var(--hairline);margin-bottom:22px}
.seg{display:inline-flex;border:1px solid #e5e5e5;border-radius:8px;overflow:hidden}
.seg button{font:inherit;font-weight:500;border:0;background:#fff;color:var(--secondary);height:34px;padding:0 14px;cursor:pointer}
.seg button+button{border-left:1px solid #e5e5e5}
.seg button[aria-pressed=true]{background:#f4f4f4;color:var(--ink)}
.seg button:focus-visible,input:focus-visible,select:focus-visible{outline:2px solid var(--ink);outline-offset:2px}
.lvl{display:flex;align-items:center;gap:12px;flex:1;min-width:320px}
.lvl input{flex:1;accent-color:#141414}
.lvl output{min-width:260px;font-variant-numeric:tabular-nums}
.dirs{display:grid;grid-template-columns:repeat(3,1fr);gap:20px}
.dirs h2{margin-bottom:2px}.dirs p{color:var(--muted);font-size:13px;margin-bottom:12px;min-height:38px}
.dirs svg.lc{width:100%;height:auto;border-radius:10px}
.small{display:flex;gap:10px;align-items:flex-end;margin-top:12px;color:var(--muted)}
.small svg.lc{width:100px;height:auto;border-radius:6px}
details{margin-top:26px;border-top:1px solid var(--hairline);padding-top:14px}
summary{cursor:pointer;font-weight:500}
.traits{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px 24px;margin-top:14px}
.traits label{display:grid;gap:6px;font-size:13px;color:var(--muted)}
.traits .seg button{height:30px;padding:0 10px;font-size:13px}
.foot{margin-top:22px;color:var(--muted);font-size:13px;max-width:70ch}
@media (max-width:860px){.dirs{grid-template-columns:1fr}.traits{grid-template-columns:1fr}.lvl{min-width:0;flex-basis:100%;flex-wrap:wrap}.lvl output{min-width:0;flex-basis:100%}.seg{flex-wrap:wrap}body{padding:20px 16px 40px}}
`;
  const script = `
${bundle()}
const state = { month: "average", level: 12, cond: { ...PRESETS.average } };
const $ = (s) => document.querySelector(s);
const NAMES = ${JSON.stringify(SCENES.map((s) => s.name))};
const OPTIONS = { sleep: ["heavy shadows", "light shadows", "rested"], weight: ["heavier", "middle", "leaner"], activity: ["slow", "steady", "bounce"], social: ["closed", "neutral", "open"], gym: ["soft", "taking shape", "toned"], learning: ["no glasses", "glasses"] };
function draw() {
  for (const dir of ["A", "B", "C"]) {
    $("#big-" + dir).innerHTML = figureSVG({ dir, level: state.level, cond: state.cond });
    $("#small-" + dir).innerHTML = figureSVG({ dir, level: state.level, cond: state.cond, cls: "still" }) + "<span>at 120 px</span>";
  }
  const st = stageOf(state.level);
  $("#lvl-out").textContent = "Level " + state.level + " · stage " + (st + 1) + ", " + NAMES[st].toLowerCase() + " · " + MOODS[moodOf(state.cond)];
  document.querySelectorAll("[data-month]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.month === state.month)));
  document.querySelectorAll("[data-trait]").forEach((b) => b.setAttribute("aria-pressed", String(state.cond[b.dataset.trait] === Number(b.dataset.v))));
}
document.querySelectorAll("[data-month]").forEach((b) => b.addEventListener("click", () => { state.month = b.dataset.month; state.cond = { ...PRESETS[state.month] }; draw(); }));
$("#lvl").addEventListener("input", (e) => { state.level = Number(e.target.value); draw(); });
$("#traits").innerHTML = TRAITS.map((t) => '<label>' + t[0].toUpperCase() + t.slice(1) + '<span class="seg">' + OPTIONS[t].map((n, v) => '<button type="button" data-trait="' + t + '" data-v="' + v + '">' + n + '</button>').join("") + '</span></label>').join("");
$("#traits").addEventListener("click", (e) => { const b = e.target.closest("[data-trait]"); if (!b) return; state.cond[b.dataset.trait] = Number(b.dataset.v); state.month = ""; draw(); });
draw();
`;
  const col = (dir) => `<section><h2>${dir} — ${STYLES[dir].name}</h2><p>${STYLES[dir].line}</p><div id="big-${dir}"></div><div class="small" id="small-${dir}"></div></section>`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>LifeOS · Character, detailed vector</title><style>${BASE_CSS}${css}
.still *{animation:none!important}</style></head><body>
<header><h1>Character, detailed vector</h1><p>Three renderings of the same man. He breathes, blinks and shifts his weight; the tempo follows his activity.</p></header>
<div class="bar"><div class="seg" role="group" aria-label="Month"><button type="button" data-month="bad">A bad month</button><button type="button" data-month="average">An average month</button><button type="button" data-month="great">A great month</button></div>
<label class="lvl">Level<input id="lvl" type="range" min="1" max="${MAX_LEVEL}" step="1" value="12"><output id="lvl-out" for="lvl"></output></label></div>
<div class="dirs">${col("A")}${col("B")}${col("C")}</div>
<details><summary>Set each trait</summary><div class="traits" id="traits"></div></details>
<p class="foot">The level sets the stage (scene and clothes) and how much colour has arrived. The month sets the six traits, which can go back. With reduced motion switched on in the system, every picture is one still frame. Nothing is loaded from the network.</p>
<script>${script}</script></body></html>`;
}

// ---------------------------------------------------------------- write
const pages = {
  "direction-a": [directionSheet("A"), 1600, 1000],
  "direction-b": [directionSheet("B"), 1600, 1000],
  "direction-c": [directionSheet("C"), 1600, 1000],
  "conditions-a": [conditionsSheet("A"), 1600, 1000],
  "conditions-b": [conditionsSheet("B"), 1600, 1000],
  "conditions-c": [conditionsSheet("C"), 1600, 1000],
  expressions: [expressionsSheet(), 1600, 1140],
  "colour-progress": [colourSheet(), 1600, 860],
  "in-context": [await inContext(), 1920, 1080],
};
const jobs = [];
for (const [name, [html, w, h]] of Object.entries(pages)) {
  const file = path.join(work, name + ".html");
  fs.writeFileSync(file, html);
  jobs.push({ url: pathToFileURL(file).href, out: path.join(outDir, name + ".png"), w, h, dsf: 1, reducedMotion: true });
}
fs.writeFileSync(path.join(outDir, "preview.html"), preview());
fs.writeFileSync(path.join(work, "jobs.json"), JSON.stringify(jobs, null, 1));
console.log(`pages: ${Object.keys(pages).length}, preview.html: ${Math.round(fs.statSync(path.join(outDir, "preview.html")).size / 1024)} KB`);
