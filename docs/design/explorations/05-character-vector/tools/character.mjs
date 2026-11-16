// The character, as named layers in one coordinate system.
// viewBox 0 0 360 540. He stands on y = 492, his hips turn on (182, 306), his
// neck on (184, 168). Three-quarter front view: his right side (on our left) is
// the near side. Every layer is a function of a few traits and keeps to the
// anchors below, so any combination is valid.
import { S, L, A, F, G, I, spline, rect, ell, mv } from "./geom.mjs";

export const VIEW = [360, 540];
export const ANCHORS = {
  ground: [182, 492], hips: [182, 306], neck: [184, 168],
  shoulderNear: [128, 195], shoulderFar: [232, 195], wristNear: [125, 320], wristFar: [233.6, 320],
  eyeNear: [178.5, 122.6], eyeFar: [203.5, 122.6], mouth: [192, 148.5],
  collar: [186, 181], waist: [184, 308], ankleNear: [158, 462], ankleFar: [209, 458],
};
export const TRAITS = ["sleep", "weight", "activity", "social", "gym", "learning"];
export const PRESETS = {
  bad: { sleep: 0, weight: 0, activity: 0, social: 0, gym: 0, learning: 0 },
  average: { sleep: 1, weight: 1, activity: 1, social: 1, gym: 1, learning: 1 },
  great: { sleep: 2, weight: 2, activity: 2, social: 2, gym: 2, learning: 1 },
};
export const MOODS = ["tired", "neutral", "content", "confident"];
// The mood is the average of the six traits, each brought to 0..1.
export function moodOf(c) {
  const m = (c.sleep / 2 + c.weight / 2 + c.activity / 2 + c.social / 2 + c.gym / 2 + c.learning) / 6;
  return m < 0.34 ? 0 : m < 0.6 ? 1 : m < 0.85 ? 2 : 3;
}

export const OUTFITS = [
  { key: "hoodie", name: "Worn hoodie, joggers", sleeve: "long", ease: 3, hem: 317, legs: "jog", shoe: "worn", hair: "messy", stubble: true },
  { key: "sweat", name: "Sweatshirt, joggers", sleeve: "long", ease: 2, hem: 315, legs: "jog", shoe: "worn", hair: "short" },
  { key: "tee", name: "T-shirt, jeans", sleeve: "short", ease: 1, hem: 313, legs: "jeans", shoe: "plain", hair: "short" },
  { key: "shirt", name: "Shirt tucked in, chinos", sleeve: "long", ease: 1, hem: 305, tucked: true, legs: "chino", shoe: "plain", hair: "short" },
  { key: "knit", name: "Jumper over a shirt", sleeve: "long", ease: 2, hem: 314, legs: "chino", shoe: "smart", hair: "short" },
  { key: "jacket", name: "Jacket over a T-shirt", sleeve: "long", ease: 2.5, hem: 305, tucked: true, legs: "chino", shoe: "smart", hair: "short" },
];

// ------------------------------------------------------------------ head
const EXPR = [
  { bi: -1.7, bo: 1.9, lid: 0.72, mouth: "tired" },
  { bi: 0, bo: 0, lid: 0.95, mouth: "neutral" },
  { bi: -0.6, bo: -0.7, lid: 0.93, mouth: "smile" },
  { bi: 0.9, bo: -1.5, lid: 1, mouth: "grin" },
];
const GAZE = [{ gx: 0.4, gy: 2, lid: 0.76 }, { gx: 1, gy: 0.1, lid: 1 }, { gx: -1.3, gy: 0, lid: 1 }];
const SLEEP_LID = [0.6, 0.9, 1];

function eye(cx, x1, y1, x2, y2, r, open, gx, gy) {
  const top = 123 - 11.5 * open;
  const ix = cx + 0.3 + gx, iy = 122.6 + gy;
  const out = [
    F(`M${x1} ${y1}Q${cx} ${top} ${x2} ${y2}Q${cx} 129.8 ${x1} ${y1}Z`, "paper", {
      edge: false,
      inner: [{ d: ell(ix, iy, r), paint: "iris" }, { d: ell(ix, iy, r * 0.46), paint: "ink" }, { d: ell(ix - 1.3, iy - 1.6, 1), paint: "paper" }],
    }),
    L(`M${x1 - 0.9} ${y1 + 0.4}Q${cx} ${top - 0.5} ${x2 + 0.9} ${y2 + 0.2}`, "hair", 2, { paint: "hair-l" }),
    L(`M${x1 + 2} ${y1 + 2.4}Q${cx} 130 ${x2 - 1.5} ${y2 + 2}`, "skin", 0.8, { soft: true }),
  ];
  // A lowered lid leaves its crease where the open eye ended.
  if (open < 0.86) out.push(L(`M${x1 + 1} ${y1 - 2.6}Q${cx} 109.5 ${x2 - 1} ${y2 - 2.8}`, "skin", 0.9, { paint: "skin-l" }));
  return out;
}

function face(c) {
  const e = EXPR[c.mood], gz = GAZE[c.social];
  const open = Math.min(e.lid, gz.lid, SLEEP_LID[c.sleep]);
  const items = [];
  // Sleep: the shadows under the eyes, in the Sleep colour.
  if (c.sleep < 2) {
    const deep = c.sleep === 0, lo = deep ? 137.4 : 133.6, v = deep ? "sleep-2" : "sleep-1";
    items.push(G("shadows", [
      A(`M171.5 128.8Q179 ${lo} 187 127.8Q179 130.8 171.5 128.8Z`, "sleep", { v, bare: true }),
      A(`M197.5 128Q203.5 ${lo} 210 128.6Q203.5 130.8 197.5 128Z`, "sleep", { v, bare: true }),
      deep ? [L("M173 134.2Q179.5 139 186 133", "skin", 0.9, { paint: "skin-l" }), L("M198.5 133.6Q204 138.4 209.4 133.8", "skin", 0.9, { paint: "skin-l" })] : [],
    ], { variant: deep ? "heavy" : "light" }));
  }
  const m = e.mouth;
  const mouth = {
    tired: [L("M185 150.4Q192 147.6 199.6 150.6", "skin", 1.9), L("M188.5 154Q192 155 195.6 153.8", "skin", 1, { soft: true })],
    neutral: [L("M183.6 148.8Q192 150.4 201 148.2", "skin", 1.9), L("M188.5 153.4Q192 154.5 196 153.2", "skin", 1, { soft: true })],
    smile: [L("M182.8 146.8Q192.5 153.6 201.8 146.2", "skin", 1.9), L("M181.4 145.4Q181.8 147 183.2 147.6", "skin", 1.1), L("M203 144.8Q202.9 146.4 201.6 147.2", "skin", 1.1)],
    grin: [
      F("M182.4 145.6Q192 148.4 202.6 144.4Q199.6 155 191.6 155.2Q185 154.6 182.4 145.6Z", "paper", { line: "skin-l", sw: 1.6 }),
      L("M180.8 144.2Q181.2 146 182.8 146.6", "skin", 1.1), L("M204 143Q203.8 144.8 202.4 145.6", "skin", 1.1),
    ],
  }[m];
  items.push(
    G("eyes", [eye(178.5, 170.5, 123, 186.5, 122.2, 4.1, open, gz.gx, gz.gy), eye(203.5, 197.5, 122.2, 209.5, 123, 3.9, open, gz.gx * 0.85, gz.gy)], { cls: "a-eyes", variant: `gaze${c.social}-open${Math.round(open * 100)}` }),
    // Brows: inner and outer ends move with the mood.
    G("brows", [
      L(`M169 ${113 + e.bo}Q177.5 ${107.8 + (e.bo + e.bi) / 2} 187.5 ${110.8 + e.bi}`, "hair", 3, { paint: "hair" }),
      L(`M197 ${110.8 + e.bi}Q203.5 ${108 + (e.bo + e.bi) / 2} 210.5 ${112.6 + e.bo}`, "hair", 3, { paint: "hair" }),
    ], { variant: MOODS[c.mood] }),
    G("nose", [
      L("M196.8 127C197.8 130.8 200.8 133 201.6 135.8C202.2 139.2 198.5 140.8 194 139.7", "skin", 1.5),
      L("M189.4 138.2Q191 136 193 137.2", "skin", 1.2),
    ], { variant: "nose" }),
    G("mouth", mouth, { variant: MOODS[c.mood] }),
  );
  // Learning: the glasses, in the Learning colour.
  if (c.learning) items.push(G("glasses", [
    A("M168.4 119.6L158.6 118.2", "learning", { stroke: 2.2 }),
    A(rect(168.4, 114.2, 20.4, 16.6, 6.4), "learning", { stroke: 2.1 }),
    A(rect(196.4, 114.2, 15.8, 16.6, 6.2), "learning", { stroke: 2.1 }),
    A("M188.8 120.4Q192.6 118.2 196.4 120.4", "learning", { stroke: 2.2 }),
  ], { variant: "glasses" }));
  return items;
}

function head(c, fit) {
  const jw = [4, 0, -2][c.weight];
  const skull = [[183, 84], [202, 88], [213, 102], [214.5, 115], [212.6, 122.5], [213.6, 132], [209.5 + jw * 0.6, 144 + jw * 0.4], [201.5, 154 + jw * 0.4], [190, 158.5 + jw * 0.5], [178, 156 + jw * 0.6], [166 - jw, 147.5 + jw * 0.5], [159.5 - jw, 136.5], [154, 121], [152, 104], [162, 89]];
  const inner = [I([[197, 127], [201.8, 135.6], [199.8, 139.8], [196.6, 138.4]], "s", { only: ["B", "C"] })];
  if (fit.stubble) inner.unshift(I([[156, 127], [169, 136], [180, 141.4], [192, 142.2], [203, 141], [213, 130], [218, 152], [196, 166], [170, 162], [152, 146]], "", { paint: "stub" }));
  const hairShort = [[158, 124, 1], [153, 116], [149.4, 103], [152.4, 88], [164, 76.4], [184, 70.6], [204.6, 72.6], [216.4, 84], [217.6, 99], [214.6, 111.6, 1], [213.4, 102.6], [210.6, 95.4, 1], [200, 91.6], [186, 94.6], [174, 92.4], [166.6, 96.4, 1], [165.2, 108], [163.6, 119.4, 1]];
  const hairMessy = [[157.5, 123, 1], [150.6, 117], [146, 109, 1], [150.4, 103], [145.4, 94, 1], [151.6, 89], [149.6, 79, 1], [159, 79.6], [161.6, 69.6, 1], [170, 75.6], [176.6, 65.6, 1], [184, 73], [192.4, 65, 1], [197.4, 74], [207.6, 69, 1], [209.6, 80], [219, 80.6, 1], [217, 92], [221.6, 100, 1], [217, 106], [215, 114.5, 1], [212, 105], [207.4, 98.6, 1], [203.4, 106, 1], [197.4, 98], [191.4, 106.6, 1], [185.4, 98.6], [178.4, 105, 1], [173.4, 97], [167, 102.6], [165.4, 113], [163.4, 119.5, 1]];
  const messy = fit.hair === "messy";
  return G("head", [
    G("skull", [
      S(skull, "skin", { inner }),
      S([[157, 114.6], [163.6, 117.4], [165.2, 126], [161.6, 134.8], [156.6, 132.4], [153.8, 122]], "skin", { vol: 0.5 }),
      L("M158.6 119.6Q162.6 122 161.4 128", "skin", 1, { soft: true }),
    ], { variant: `w${c.weight}${fit.stubble ? "-stubble" : ""}` }),
    G("hair", [
      S(messy ? hairMessy : hairShort, "hair", { vol: 0.8, inner: messy ? [] : [I([[158, 126], [150, 116], [147, 103], [150, 95], [166.6, 97.4], [165.4, 108], [164, 122]], "h")] }),
      messy
        ? [L("M158 96Q166 84 178 80", "hair", 1.1, { paint: "hair-h" }), L("M190 79Q202 82 209 92", "hair", 1.1, { paint: "hair-h" })]
        : [L("M208 90Q192 80.6 171 88.6", "hair", 1.1, { paint: "hair-h" }), L("M211.6 85Q196 75.4 173 80.6", "hair", 1.1, { paint: "hair-h" })],
    ], { variant: fit.hair }),
    G("face", face(c)),
  ], { cls: "a-head" });
}

// ------------------------------------------------------------------ body
// The clothed torso. Shoulders, chest and arms follow gym; waist, hips and
// belly follow weight. The neck opening and the hem are fixed anchors.
function torsoShape(c, ease, hem) {
  const { weight: w, gym: g } = c;
  const sy = [191, 187.5, 184.5][g];
  const sx1 = [121.5, 117, 111.5][g] - (w === 0 ? 1 : 0), sx2 = [232.5, 237, 242.5][g] + (w === 0 ? 1 : 0);
  const ax1 = [127, 125, 122][g] - [3, 0, 0][w] - ease, ax2 = [233, 235.6, 238.6][g] + [4, 0, 0][w] + ease;
  const wx1 = [121, 132, 139][w] + (g === 2 ? 1.5 : 0) - ease, wx2 = [246, 229, 219][w] - (g === 2 ? 1.5 : 0) + ease;
  const hx1 = [123, 131, 135][w] - ease * 0.6, hx2 = [242, 230, 225][w] + ease * 0.6;
  const by = w === 0 ? 278 : 266, sag = w === 0 ? 3.5 : 1.5;
  const pts = [[168, 174], [145, 178], [sx1, sy], [sx1 - 1, 206], [ax1, 228], [wx1, by], [hx1, hem - 14], [hx1 + 1, hem, 1], [185, hem + sag], [hx2 - 1, hem - 1, 1], [hx2, hem - 14], [wx2, by + (w === 0 ? 5 : 0)], [ax2, 228], [sx2 + 1, 206], [sx2, sy + 1], [224, 179], [201, 174], [185, 181]];
  return { pts, sx1, sx2, sy, ax1, ax2, wx1, wx2, hx1, hx2, hem, sag, by };
}
// The band at the bottom of the top, or the belt: the place of the Body colour.
const hemBand = (t, h) => [[t.hx1 + 0.4, t.hem - h], [t.hx1 + 1, t.hem, 1], [185, t.hem + t.sag], [t.hx2 - 1, t.hem - 1, 1], [t.hx2 - 0.4, t.hem - h - 1], [185, t.hem + t.sag - h]].map((p, i) => (i === 0 || i === 4 ? [p[0], p[1], 1] : p));
const crewTrim = [[165.4, 171.6, 1], [172, 180.6], [186.4, 187], [198.6, 181.6], [204.4, 172.6, 1], [199.8, 171.6, 1], [195.6, 178.4], [186.4, 182], [176, 178], [169.8, 171.2, 1]];
const armShadow = I([[96, 196], [146, 203], [143.6, 240], [141, 270], [140, 300], [139, 340], [96, 340]], "s", { only: ["A", "C"] });

function torso(c, fit) {
  const t = torsoShape(c, fit.ease, fit.hem), g = c.gym, w = c.weight;
  const body = [], over = [], back = [];
  const folds = [];
  if (g === 2) folds.push(L([[150, 222], [167, 230.5], [187, 226]], "top", 1.1, { soft: true }), L([[197, 226.4], [213, 229.6], [229, 221]], "top", 1.1, { soft: true }));
  if (w === 0) folds.push(L([[143, 291], [186, 302.5], [236, 290]], "top", 1.1, { soft: true }));
  const k = fit.key;
  if (k === "hoodie" || k === "sweat" || k === "tee" || k === "knit") {
    body.push(S(t.pts, "top", { inner: [armShadow] }), ...folds);
    if (k === "hoodie") {
      back.push(S([[160, 158], [151, 170], [147, 184], [170, 180], [171, 162]], "top", { far: true }), S([[204, 160], [214, 171], [219, 184], [200, 180], [199, 164]], "top", { far: true }));
      body.push(
        S([[152 - (w === 0 ? 4 : 0), 302], [158, 266], [215, 266], [223 + (w === 0 ? 6 : 0), 302], [188, 305]], "top", { vol: 0.6, k: 0.6 }),
        L([[160.5, 270], [157, 286], [153.5, 300]], "top", 1.1), L([[213, 270], [217, 286], [221.5, 300]], "top", 1.1),
        S([[161.6, 174, 1], [154, 182], [168, 196], [186.6, 203, 1], [189, 196], [176, 188]], "top", { vol: 0.5 }),
        S([[207, 175, 1], [214, 182], [203, 196], [186.6, 203, 1], [185, 196], [197, 188]], "top", { vol: 0.5 }),
        L([[180.6, 199], [179.4, 212], [180, 224]], "top", 1.4), L([[192.6, 199], [194, 214], [193.4, 229]], "top", 1.4),
        L("M180 224v4", "top", 2.4, { cap: "butt" }), L("M193.4 229v4", "top", 2.4, { cap: "butt" }),
      );
    }
    if (k === "sweat") body.push(L([[166, 180], [152, 200], [143, 222]], "top", 1, { soft: true }), L([[204, 181], [216, 200], [224, 220]], "top", 1, { soft: true }));
    if (k === "tee") body.push(L("M206 214h13v12q-6.5 3.6-13 0z", "top", 1, { soft: true }));
    if (k === "knit") {
      // Rib lines at the hem, and the shirt collar over the round neck.
      for (let x = t.hx1 + 6; x < t.hx2 - 3; x += 7) body.push(L(`M${x} ${t.hem - 6.4}v5.6`, "top", 0.9, { soft: true }));
      over.push(S(crewTrim, "top", { vol: 0.4 }));
    }
    const h = k === "tee" ? 3.6 : 7;
    body.push(A(hemBand(t, h), "body", { k: 0.5 }));
    if (k === "knit") over.push(A([[170, 168.6, 1], [166, 175], [173.4, 187, 1], [184.2, 180.4, 1], [177.6, 174]], "social", { k: 0.6 }), A([[200.2, 169.2, 1], [204.4, 175.4], [199.6, 186.4, 1], [188.6, 180.4, 1], [194.8, 174.2]], "social", { k: 0.6 }));
    else over.push(A(crewTrim, "social"));
  }
  if (k === "shirt") {
    body.push(
      S(t.pts, "top", { inner: [armShadow] }), ...folds,
      L([[187, 184], [189.6, 240], [190, t.hem - 6]], "top", 1.2), L([[181.6, 186], [184, 240], [184.6, t.hem - 6]], "top", 1, { soft: true }),
      ...[202, 222, 242, 262, 282].map((y) => F(ell(187 + (y - 180) * 0.022, y, 1.5), "paper", { line: "top-l", sw: 0.8 })),
      L("M205 214h14v12q-7 4-14 0z", "top", 1, { soft: true }),
      L([[t.wx1 + 6, t.by + 16], [t.wx1 + 16, t.by + 24], [t.wx1 + 12, t.hem - 7]], "top", 1, { soft: true }),
      L([[t.wx2 - 5, t.by + 14], [t.wx2 - 14, t.by + 24], [t.wx2 - 9, t.hem - 7]], "top", 1, { soft: true }),
    );
    body.push(belt(t));
    over.push(
      F([[173, 170], [186.4, 188, 1], [198, 171]], "skin", { edge: false, k: 0.4 }),
      A([[169.4, 167.6, 1], [165, 174.6], [173, 189.4, 1], [183.6, 181.4, 1], [177.4, 174.4]], "social", { k: 0.6 }),
      A([[200.4, 168.4, 1], [205, 175], [200.2, 188.8, 1], [189.4, 181.4, 1], [195.2, 174.6]], "social", { k: 0.6 }),
    );
  }
  if (k === "jacket") {
    const tee = torsoShape(c, 0.5, fit.hem), e = fit.ease, d = w === 0 ? 5 : 0;
    body.push(
      S(tee.pts, "top2", { inner: [I([[150, 170], [182, 176], [181 + d, 300], [176 + d, 340], [150, 340]], "s"), I([[226, 170], [203, 176], [205 + d, 300], [207 + d, 340], [240, 340]], "s")] }),
      belt(tee),
      S([[168, 174], [146, 178], [t.sx1, t.sy], [t.sx1 - 1, 206], [t.ax1, 228], [t.wx1, t.by], [t.hx1, 314], [t.hx1 + 2, 331, 1], [177 + d * 0.4, 331, 1], [179.6 + d, 300], [181 + d, 262], [179, 238, 1], [171, 200], [166, 180, 1]], "top", { inner: [armShadow] }),
      S([[201, 174], [222, 179], [t.sx2, t.sy + 1], [t.sx2 + 1, 206], [t.ax2, 228], [t.wx2, t.by + d], [t.hx2, 312], [t.hx2 - 2, 328, 1], [205.6 + d, 329, 1], [205 + d, 300], [204 + d, 262], [203, 236, 1], [204.6, 200], [203.6, 182, 1]], "top"),
      S([[166.6, 175, 1], [159.6, 186], [165.6, 200.6, 1], [162.4, 206.4, 1], [180.4, 239, 1], [176.4, 202], [171, 181]], "top", { vol: 0.5 }),
      S([[202, 175, 1], [208.6, 187], [204.4, 200.4, 1], [207.6, 205.4, 1], [203, 237, 1], [200.6, 200], [199.6, 181]], "top", { vol: 0.5 }),
      F(ell(178 + d * 0.5, 262, 2.2), "top-s", { line: "top-l", sw: 0.9 }),
      L([[t.wx1 + 8, 284], [t.wx1 + 22, 286]], "top", 1.2), L([[t.wx2 - 6, 282], [t.wx2 - 17, 284.6]], "top", 1.2),
      ...(g === 2 ? [L([[150, 222], [160, 228], [170, 229.4]], "top", 1.1, { soft: true })] : []),
    );
    over.push(A(crewTrim, "social"));
  }
  return { back, body, over };
}
function belt(t) {
  const y = t.hem - 8.4;
  return [
    A([[t.hx1 + 0.6, y, 1], [t.hx1 + 1.2, y + 8.6, 1], [185, y + 9.6 + t.sag], [t.hx2 - 1, y + 7.6, 1], [t.hx2 - 0.4, y - 1, 1], [185, y + 1 + t.sag]], "body", { k: 0.5 }),
    F(rect(184.6, y + t.sag - 0.4, 11.6, 11, 2.2), "paper", { line: "ink", sw: 1.3 }),
    L(`M190.4 ${y + t.sag + 2.4}v5.4`, "top", 1.2, { paint: "ink" }),
  ];
}

// The arm from shoulder to wrist: [outer contour down, inner contour up].
function limb(c, e, far) {
  const { gym: g, weight: w } = c;
  const o = ([4, 0, -4][g] - (w === 0 ? 1.5 : 0) - e * 0.7) * (far ? 0.7 : 1), fo = [2, 0, -2.6][g] - e * 0.5, sy = [3.5, 0, -2.5][g];
  if (far) return { o, fo, sy, pts: [[222, 181 + sy * 0.3], [234, 184 + sy], [240.5 - o, 193 + sy], [244 - o, 215], [243.4 - o * 0.7, 244], [241.6 - fo, 266], [239 - fo, 294], [236.4 - fo * 0.5, 318, 1], [223, 318, 1], [222.4, 294], [221, 266], [220, 240], [219, 216], [218, 197]] };
  return { o, fo, sy, pts: [[143, 181 + sy * 0.3], [128, 183 + sy], [118 + o, 192.5 + sy], [113.5 + o, 214], [114 + o * 0.7, 244], [115.5 + fo, 266], [118 + fo, 294], [121 + fo * 0.5, 318, 1], [135, 318, 1], [135.6 + e * 0.3, 294], [136.6 + e * 0.3, 266], [137.6, 240], [138.6, 216], [143, 197]] };
}
function hand(x, y, far) {
  const P = (pts) => pts.map(([px, py, k]) => [x + px * 1.22, y + py * 1.22, k]);
  const o = {};
  return [
    S(P([[-5.6, 0, 1], [-8, 9], [-8.4, 20], [-6.8, 28.6], [-5, 33.6], [-2.6, 34.4], [-1.4, 31.8, 1], [0.2, 35.4], [2.2, 35], [3, 32, 1], [4.6, 33.6], [6, 28.4], [6.4, 18], [6.2, 8], [5.8, 0, 1]]), "skin", { vol: 0.6, ...o }),
    S(P([[1.5, 5], [7.5, 8.5], [10.8, 16.5], [10, 24.5], [7, 26.4], [5.2, 19.5], [2.2, 13.5]]), "skin", { vol: 0.4, ...o }),
    L(P([[-1.8, 24.6], [-1.4, 31.8]]), "skin", 0.9, { soft: true }), L(P([[2.4, 25], [3, 32]]), "skin", 0.9, { soft: true }),
  ];
}
function arm(c, fit, far) {
  const long = fit.sleeve === "long";
  const sl = limb(c, fit.ease, far), bare = limb(c, 0, far);
  const X = (x) => (far ? 362 - x + (far ? 0 : 0) : x); // mirror about x = 181 for the far arm details
  const items = [], o = far ? { far: true } : {};
  const wristX = far ? 230.6 - sl.fo * 0.25 : 128 + sl.fo * 0.25;
  items.push(hand(wristX, 322.5, far));
  if (!far) items.push(A(rect(120.8 + bare.fo * 0.4, 318, 14.6 - bare.fo * 0.4, 5.8, 1.6), "gym"));
  if (long) {
    items.push(S(sl.pts, "top", o));
    items.push(L([[X(116.5 + sl.fo), 261], [X(122), 264.6], [X(127), 262]], "top", 1.1, { soft: !far }), L([[X(136), 267], [X(131.6), 269.6]], "top", 1.1, { soft: !far }));
    if (c.gym > 0 && !far) items.push(L([[121 + sl.o, 199], [127 + sl.o * 0.5, 209.6], [136, 212.6]], "top", 1.1, { soft: true }));
    const cuff = far ? [[222.2, 310.6, 1], [237.8 - sl.fo * 0.5, 310.6, 1], [237 - sl.fo * 0.5, 319, 1], [222.6, 319, 1]] : [[120 + sl.fo * 0.5, 310.6, 1], [136.2, 310.6, 1], [135.6, 319, 1], [120.6, 319, 1]];
    if (fit.key !== "jacket") items.push(S(cuff, "top", { vol: 0.4, ...o }));
    if ((fit.key === "hoodie" || fit.key === "sweat" || fit.key === "knit") && !far) for (const x of [124.4, 128.2, 132]) items.push(L(`M${x + sl.fo * 0.3} 312.4v5`, "top", 0.8, { soft: true }));
    if (fit.key === "shirt" && !far) items.push(F(ell(132, 315, 1.2), "paper", { line: "top-l", sw: 0.7 }));
    if (fit.key === "jacket" && !far) items.push(F(ell(132.2, 313, 1.2), "top-s", { line: "top-l", sw: 0.7 }), F(ell(132.4, 308, 1.2), "top-s", { line: "top-l", sw: 0.7 }));
  } else {
    items.push(S(bare.pts, "skin", o));
    if (!far && c.gym === 2) items.push(L([[132.6, 262], [129, 276], [128, 292]], "skin", 1, { soft: true }), L([[115, 243], [120, 251], [126.6, 253]], "skin", 1, { soft: true }));
    const o2 = sl.o - 1.5;
    const sleeve = far
      ? [[222, 181 + sl.sy * 0.3], [234, 184 + sl.sy], [240.5 - o2, 193 + sl.sy], [244 - o2, 215], [244.6 - o2, 236, 1], [218.6, 240, 1], [218.6, 216], [218, 197]]
      : [[143, 181 + sl.sy * 0.3], [128, 183 + sl.sy], [118 + o2, 192.5 + sl.sy], [113.5 + o2, 214], [112.6 + o2, 236, 1], [139.6, 240, 1], [139.4, 216], [143, 197]];
    items.push(S(sleeve, "top", o));
    if (!far) items.push(L([[113.5 + o2, 232.6], [126, 235.6], [139, 236.4]], "top", 0.9, { soft: true }));
  }
  return items;
}

// Trousers and shoes. The feet never move: posture and motion start at the hips.
function legs(c, fit) {
  const t = torsoShape(c, 0, 300), w = c.weight, lw = [-3.5, 0, 2][w];
  const jog = fit.legs === "jog";
  const near = jog
    ? [[t.hx1 - 1, 294, 1], [t.hx1 - 3, 330], [t.hx1 + 4 + lw, 396], [143.6, 448], [146.4, 457, 1], [146.4, 467, 1], [170.6, 468, 1], [170.6, 458, 1], [175, 448], [177, 396], [186, 328, 1], [193, 294, 1]]
    : [[t.hx1, 294, 1], [t.hx1 - 1, 328], [t.hx1 + 6 + lw, 396], [144, 467.6, 1], [172, 469.6, 1], [175.6, 396], [186, 326, 1], [193, 294, 1]];
  const far = jog
    ? [[178, 294, 1], [182, 328], [188, 396], [193.6, 444], [196.6, 453, 1], [196.6, 463, 1], [220, 462, 1], [220, 452, 1], [224, 444], [t.hx2 - 2.6 - lw, 396], [t.hx2 + 2, 330], [t.hx2 + 1, 294, 1]]
    : [[178, 294, 1], [182, 326], [189.6, 396], [195, 464, 1], [222.6, 462, 1], [t.hx2 - 5 - lw, 396], [t.hx2 + 1, 328], [t.hx2, 294, 1]];
  const items = [
    S(far, "bottom", { inner: [I([[176, 290], [198, 290], [199, 396], [203, 474], [191, 474], [187, 396], [180, 332]], "s")] }),
    L([[198, 390], [206, 393.4], [215, 390]], "bottom", 1.1, { soft: true }),
    S(near, "bottom"),
    L([[150, 392], [158, 396], [168, 393]], "bottom", 1.1, { soft: true }),
    L([[190.6, 298], [189.4, 314], [187, 325]], "bottom", 1.1),
    L([[t.hx1 + 4, 306], [t.hx1 + 8, 318], [t.hx1 + 19, 323]], "bottom", 1.1), L([[t.hx2 - 4, 305], [t.hx2 - 8, 316], [t.hx2 - 17, 320]], "bottom", 1.1),
  ];
  if (jog) items.push(
    L([[145, 444], [153, 448], [162, 445.6]], "bottom", 1.1, { soft: true }), L([[153, 434], [163, 438], [173.6, 435]], "bottom", 1.1, { soft: true }),
    L([[198, 438], [207, 442], [219, 438.6]], "bottom", 1.1, { soft: true }),
    L("M146.4 457.4L170.6 458.4", "bottom", 1.1), L("M196.6 453.4L220 452.4", "bottom", 1.1),
    ...[151, 156, 161, 166].map((x) => L(`M${x} 460v5.4`, "bottom", 0.8, { soft: true })),
  );
  else {
    items.push(L([[160, 332], [159.4, 396], [158.4, 463]], "bottom", 1, { soft: true }), L([[208, 332], [208, 396], [208.6, 458]], "bottom", 1, { soft: true }));
    if (fit.legs === "jeans") items.push(L("M144.2 461.4L172 463.4", "bottom", 1.1), L("M194.8 458L222.4 456", "bottom", 1.1));
  }
  return items;
}
// Activity: its colour is on the laces; an active month brings running shoes with the colour on the sole as well.
function shoes(c, fit) {
  const run = c.activity === 2;
  const one = (x, y, kind) => {
    const nearShoe = kind === "near";
    const P = (pts) => pts.map((p) => [x + p[0] * (nearShoe ? 1.1 : 1.24), y + p[1] * 1.24, p[2]]);
    const up = nearShoe
      ? [[-12, 0, 1], [-14.6, 10], [-14.2, 19], [-8, 24.4], [10, 26], [24, 24.6], [28.4, 19.6], [24, 12.6], [15, 6], [11, 0, 1]]
      : [[-12, 0, 1], [-15, 9], [-15.6, 18], [-13, 22.6, 1], [30, 22.6, 1], [35, 18.6], [33, 12.4], [24, 7.4], [14, 3.6], [11, 0, 1]];
    const th = run ? 2.6 : 0;
    const sole = nearShoe
      ? [[-14.9, 17 - th], [-14.6, 22], [-8.4, 28], [10, 29.8], [24.6, 28.2], [29.6, 22], [28.6, 17.6 - th], [24, 21.4 - th], [10, 22.8 - th], [-8, 21 - th]]
      : [[-16.2, 17 - th, 1], [-16.4, 23.4], [-14, 26.4, 1], [31, 26.4], [36.6, 21], [35.2, 16.4 - th], [30, 19.4 - th], [-10, 19.4 - th]];
    const items = [S(P(up), "shoe", { vol: 0.7 })];
    items.push(run ? A(P(sole), "activity", { k: 0.8 }) : S(P(sole), "sole", { vol: false, k: 0.8 }));
    if (run) {
      items.push(nearShoe ? L(P([[-13, 25.4], [-7, 27.2], [10, 28.6], [25, 26.8]]), "sole", 1.3, { paint: "paper" }) : L(P([[-15, 23.4], [31, 23.6], [35, 20.4]]), "sole", 1.3, { paint: "paper" }));
      items.push(nearShoe ? L(P([[-12.6, 11], [-4, 15], [-2, 20.4 - th]]), "shoe", 1.1, { soft: true }) : L(P([[-13, 9], [-3, 12.4], [0, 18.6 - th]]), "shoe", 1.1, { soft: true }));
    } else if (fit.shoe === "smart") items.push(nearShoe ? L(P([[4, 21], [9, 14], [19, 10.6]]), "shoe", 1, { soft: true }) : L(P([[14, 18.6], [18, 11], [27, 9.4]]), "shoe", 1, { soft: true }));
    else items.push(nearShoe ? L(P([[8, 22.2], [12, 15], [22, 12]]), "shoe", 1, { soft: true }) : L(P([[20, 19], [23, 12.4], [31, 10.6]]), "shoe", 1, { soft: true }));
    // Laces, in the Activity colour.
    const laces = nearShoe ? [[[1, 9.6], [10.6, 11.4]], [[3.6, 13.4], [13, 15]], [[-0.6, 6], [8.6, 8]]] : [[[6, 5.4], [14.6, 7.4]], [[9.6, 8.6], [18, 10.4]], [[3, 2.6], [11, 4.4]]];
    for (const l of laces) items.push(A(spline(P(l), false), "activity", { stroke: 1.7, bare: true }));
    return G("shoe-" + kind, items);
  };
  return [one(209, 455.6, "far"), one(158, 455, "near")];
}

// ------------------------------------------------------------------ assembly
// The head is drawn at 100 % and placed 8 % larger about the chin, for a face that reads.
const HEAD_PLACE = "translate(184 160) scale(1.08) translate(-184 -160)";
const POSTURE = [
  { up: "rotate(2.2 182 306) translate(0 3)", girdle: "translate(184 0) scale(.955 1) translate(-184 0)", head: "translate(3.6 5) rotate(7.5 184 168)", near: "translate(-2 -2.4) rotate(-3.4 131 195)", far: "translate(2 -2.4) rotate(3.4 229 195)" },
  { up: "", girdle: "", head: "", near: "translate(-3 0)", far: "translate(3 0)" },
  { up: "rotate(-0.8 182 306) translate(0 -1.6)", girdle: "translate(184 0) scale(1.025 1) translate(-184 0)", head: "translate(-1.4 -2.2) rotate(-3 184 168)", near: "translate(-3 1) rotate(2.6 131 195)", far: "translate(3 1) rotate(-2.6 229 195)" },
];

// cond: { sleep, weight, activity, social, gym: 0 worst .. 2 best; learning: 0 or 1 }.
// mood may be forced (0..3); otherwise it is computed from the traits.
export function buildCharacter({ stage = 0, cond = PRESETS.average, mood }) {
  const fit = OUTFITS[stage];
  const c = { ...cond, mood: mood ?? moodOf(cond) };
  const p = POSTURE[c.social];
  const t = torso(c, fit);
  const neckW = c.weight === 0 ? 3 : 0;
  const neck = [
    S([[169.6 - neckW, 148], [200.4 + neckW, 150], [201 + neckW, 170], [206, 181], [164, 181], [169 - neckW, 168]], "skin", { vol: false, inner: [I([[166, 146], [203, 148], [202, 162], [191, 167.4], [178, 165.4], [168, 160]], "s")] }),
    c.weight === 0 ? L([[177, 162.6], [189, 165.6], [200, 162]], "skin", 1, { soft: true }) : null,
  ];
  const wrap = (items, tf, id) => (tf ? G(id, items, { tf }) : G(id, items));
  // A variant names the drawing a layer needs for this state. The most
  // significant part comes first, so a replacement file may be less specific
  // (see figure.mjs): "torso/shirt" stands for every weight and gym.
  const w = `w${c.weight}`, g = `g${c.gym}`;
  return G("character", [
    F(ell(186, 492.6, 66, 6.5), "shadow", { edge: false }),
    G("lower", [G("shoes", shoes(c, fit), { variant: c.activity === 2 ? "run" : fit.shoe }), G("legs", legs(c, fit), { variant: `${fit.legs}-${w}` })], { cls: "a-low" }),
    G(null, [wrap([G(null, [
      wrap([
        G("top-back", t.back, { variant: fit.key }),
        wrap([G("arm-far", arm(c, fit, true), { variant: `${fit.key}-${g}-${w}` })], p.far, null),
        G("neck", neck, { variant: w }),
        G("torso", t.body, { variant: `${fit.key}-${w}-${g}` }),
        G("collar", t.over, { variant: fit.key }),
        wrap([G("arm-near", arm(c, fit, false), { variant: `${fit.key}-${g}-${w}` })], p.near, null),
      ], p.girdle, null),
      wrap([G(null, [head(c, fit)], { tf: HEAD_PLACE })], p.head, null),
    ], { cls: "a-up" })], p.up, "upper")], { cls: "a-shift" }),
  ], { cls: "a-all" });
}
