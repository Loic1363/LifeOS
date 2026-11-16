// Colours. Greys and area colours are the LifeOS light theme tokens, copied
// here so the tools stay standalone. Everything else is a proposal of this
// exploration: a grey value and a full value per material, mixed by the level.

export const TOKENS = { paper: "#ffffff", ink: "#141414", dark: "#3a3a3a", shade: "#b8b8b8", tone: "#dcdcdc", mist: "#eeeeee", ground: "#d0d0d0" };
export const AREAS = { sleep: "#664af8", body: "#ef6818", activity: "#139c7e", social: "#f20575", gym: "#6e9d0e", learning: "#b98600", heart: "#bf59c6", drinks: "#136cb2" };

// ---- OKLab, for mixes that do not turn muddy half-way
const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const gam = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
export function toLab(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = lin(((n >> 16) & 255) / 255), g = lin(((n >> 8) & 255) / 255), b = lin((n & 255) / 255);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
export function toHex([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const ch = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
  return "#" + ch.map((c) => Math.round(Math.max(0, Math.min(1, gam(c))) * 255).toString(16).padStart(2, "0")).join("");
}
export function mixHex(a, b, t) {
  const A = toLab(a), B = toLab(b);
  return toHex([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t]);
}
const tone = (hex, dL, chroma = 1) => {
  const [L, a, b] = toLab(hex);
  return toHex([Math.max(0.16, Math.min(0.985, L + dL)), a * chroma, b * chroma]);
};

// ---- Levels and stages
export const STAGE_LEVELS = [1, 4, 8, 13, 18, 24];
export const MAX_LEVEL = 24;
export const stageOf = (level) => STAGE_LEVELS.reduce((s, from, i) => (level >= from ? i : s), 0);

// Colour arrives material by material: [first level with some colour, level at full colour].
// Skin first, then hair, clothes from top to shoes, then the scene from the
// things he owns to the walls and the sky.
export const WINDOWS = {
  skin: [1, 8], hair: [2, 8], iris: [2, 8],
  top: [4, 12], top2: [4, 12], bottom: [6, 13], belt: [6, 13], shoe: [8, 14], sole: [8, 14],
  plant: [10, 17], pot: [11, 17], wood: [11, 18], wood2: [11, 18], fab: [13, 19], fab2: [13, 19], metal: [13, 19],
  floor: [15, 21], wall: [16, 22], wall2: [16, 22], sky: [17, 23], glass: [17, 23], far: [18, 24], grass: [18, 24], roof: [18, 24],
  white: [16, 22], dark: [13, 19],
};
export const amount = (name, level) => {
  const [a, b] = WINDOWS[name];
  return Math.max(0, Math.min(1, (level - a + 1) / (b - a + 1)));
};

// ---- Materials: [grey, full]
const BODY = { skin: ["#c9c5c1", "#e3a783"], hair: ["#474747", "#4a3324"], iris: ["#3d3d3d", "#4f3524"] };
// Clothes per stage. Full values stay well under the chroma of the area
// colours, so that the six area marks remain the most saturated things on him.
const CLOTHES = [
  { top: ["#a8a8a8", "#8793a3"], top2: ["#a8a8a8", "#8793a3"], bottom: ["#7c7c7c", "#5d6672"], belt: ["#555555", "#6b4a33"], shoe: ["#5e5e5e", "#6b6258"], sole: ["#cfcfcf", "#dcd5c8"] },
  { top: ["#b6b6b6", "#6d8fae"], top2: ["#b6b6b6", "#6d8fae"], bottom: ["#7c7c7c", "#5d6672"], belt: ["#555555", "#6b4a33"], shoe: ["#5e5e5e", "#6b6258"], sole: ["#cfcfcf", "#dcd5c8"] },
  { top: ["#d8d8d8", "#f0dfc0"], top2: ["#d8d8d8", "#f0dfc0"], bottom: ["#787878", "#4f6b8f"], belt: ["#555555", "#6b4a33"], shoe: ["#e2e2e2", "#f3efe6"], sole: ["#c4c4c4", "#d6cdbd"] },
  { top: ["#d0d0d0", "#8eb2d1"], top2: ["#d0d0d0", "#8eb2d1"], bottom: ["#9c9c9c", "#b79c74"], belt: ["#555555", "#6b4a33"], shoe: ["#e2e2e2", "#f3efe6"], sole: ["#c4c4c4", "#d6cdbd"] },
  { top: ["#7e7e7e", "#924e47"], top2: ["#e4e4e4", "#f1e4cb"], bottom: ["#b2b2b2", "#c9b592"], belt: ["#555555", "#6b4a33"], shoe: ["#505050", "#6a4630"], sole: ["#2e2e2e", "#33271f"] },
  { top: ["#707070", "#3f6652"], top2: ["#e4e4e4", "#f1e4cb"], bottom: ["#5e5e5e", "#3c4658"], belt: ["#555555", "#6b4a33"], shoe: ["#505050", "#6a4630"], sole: ["#2e2e2e", "#33271f"] },
];
const RUNNING = { shoe: ["#e6e6e6", "#eef0f2"], sole: ["#f4f4f4", "#ffffff"] };
// Scenery is kept pale at every level, so the man stays the darkest thing in the picture.
const SCENE = {
  wall: ["#ededed", "#f3ecdf"], wall2: ["#e0e0e0", "#dfe8dd"], floor: ["#d8d8d8", "#dcc6a6"],
  wood: ["#bfbfbf", "#bd9263"], wood2: ["#9c9c9c", "#93694a"], fab: ["#cbcbcb", "#c5d3de"], fab2: ["#b2b2b2", "#dbb9a2"],
  plant: ["#ababab", "#6f9d74"], pot: ["#cacaca", "#cb9170"], sky: ["#e9e9e9", "#cde2f1"], glass: ["#ededed", "#e2eef5"],
  metal: ["#9a9a9a", "#8d97a3"], white: ["#fbfbfb", "#fffdf8"], dark: ["#666666", "#444a59"], far: ["#d4d4d4", "#b6c6d6"],
  grass: ["#d6d6d6", "#b7d39d"], roof: ["#9e9e9e", "#ab6850"],
};
export const SCENE_MATERIALS = Object.keys(SCENE);
export const SKIN_TONES = { light: "#eebd9f", default: "#e3a783", tan: "#c98a62", brown: "#9c6644", deep: "#6e452e" };

// Per direction: A prints light flat tones under an ink line, B pushes the
// chroma a little, C is the reference.
function adjust(dir, name, hex, isScene) {
  if (dir === "A") return mixHex(hex, "#ffffff", isScene ? 0.5 : name === "hair" || name === "iris" ? 0.08 : 0.34);
  if (dir === "B") return tone(hex, 0, 1.1);
  return hex;
}

// The colour of every material at a level, with its three derived tones:
// -s one flat shade, -h one light rim, -l the line tone.
export function palette({ dir = "C", stage, level, running = false, skinTone = "default" }) {
  stage ??= stageOf(level);
  const out = {};
  const put = (name, pair, isScene) => {
    const base = adjust(dir, name, mixHex(pair[0], pair[1], amount(name, level)), isScene);
    const L = toLab(base)[0];
    out[name] = base;
    out[name + "-s"] = tone(base, L < 0.42 ? -0.07 : isScene ? -0.06 : -0.085, 1.06);
    out[name + "-h"] = tone(base, L < 0.42 ? 0.1 : 0.075, 0.9);
    out[name + "-l"] = tone(base, L < 0.5 ? -0.2 : isScene ? -0.2 : -0.36, 1.1);
  };
  put("skin", [BODY.skin[0], SKIN_TONES[skinTone]]);
  put("hair", BODY.hair);
  put("iris", BODY.iris);
  const cl = { ...CLOTHES[stage], ...(running ? RUNNING : {}) };
  for (const k of Object.keys(cl)) put(k, cl[k]);
  for (const k of Object.keys(SCENE)) put(k, SCENE[k], true);
  out.stub = mixHex(out.skin, out.hair, 0.3);
  out.shadow = stage === 5 ? out["grass-s"] : out["floor-s"];
  out.paper = TOKENS.paper;
  out.ink = TOKENS.ink;
  out.sline = dir === "A" ? TOKENS.shade : out["wall-l"];
  for (const k of Object.keys(AREAS)) out["a-" + k] = AREAS[k];
  out["a-sleep-1"] = mixHex(out.skin, AREAS.sleep, 0.42);
  out["a-sleep-2"] = mixHex(out.skin, AREAS.sleep, 0.78);
  return out;
}
export const paletteCSS = (o) => Object.entries(palette(o)).map(([k, v]) => `--${k}:${v}`).join(";");
