// The character: one skeleton per stage, drawn in passes ("layers") that each
// read one trait. Every sprite is a 48 x 48 cell, the character faces right and
// its feet rest on row 43 (the ground line is row 44).
//
//   stage      0..6   which body (level, never lost)
//   weight     0..2   silhouette: heavier, middle, leaner
//   gym        0..2   arms and belly: soft, middle, defined
//   sleep      0..2   eyes: heavy shadows, light shadows, none
//   social     0..2   posture: hunched, neutral, upright and open
//   activity   0..2   walk: slow with a breath puff, normal, brisk
//   learning   0..1   accessory: absent, present
//
// dir is "A" (ink and two greys, accents as single pixels) or "B" (greys plus
// the area colour on each trait). Direction C uses the B sprites over a scene.
import { Grid, Mask, text, textWidth } from "./pixel.mjs";

export const CELL = 48;
export const GROUND_Y = 44;
const ANKLE_Y = 41;
export const WALK_FRAMES = 8;
export const IDLE_FRAMES = 8; // rest, rest, in, in, rest, blink, in, in

const rad = (d) => (d * Math.PI) / 180;
const R = Math.round;
const P = (x, y) => ({ x, y });
const add = (a, b, k = 1) => P(a.x + b.x * k, a.y + b.y * k);

// ------------------------------------------------------------------ heads
// K ink, F fur of the stage, W skin. Each head carries the same two-pixel tuft.
const HEADS = {
  primate: {
    rows: [
      "....KK........",
      "...KKKKKK.....",
      "..KFFFFFFK....",
      ".KFFFFFFFFK...",
      "KKFFFFKKKKKK..",
      "KWKFFWWWWWWK..",
      "KWKFWWWWWWWKK.",
      ".KFFWWWWWWWWWK",
      ".KFFFWWWWWWWWK",
      "..KFFFWWWWWWK.",
      "...KKKKKKKKK..",
    ],
    eye: [8, 5], mouth: [10, 9], nostril: [12, 7],
  },
  hominid: {
    rows: [
      "....KK.......",
      "...KKKKKK....",
      ".KKFFFFFFKK..",
      ".KFFFFFFFFFK.",
      "KFFFFFFKKKKKK",
      "KFFFFWWWWWWK.",
      "KFFFWWWWWWWK.",
      "KFFFWWWWWWWWK",
      ".KFFWWWWWWWWK",
      ".KFFFWWWWWWK.",
      "..KFFFWWWWK..",
      "...KKKKKKK...",
    ],
    eye: [8, 5], mouth: [9, 9],
  },
  shaggy: {
    rows: [
      "....KK.......",
      "...KKKKKKK...",
      ".KKKKKKKKKKK.",
      "KKKKKKKKKKKK.",
      "KKKKKKWWWWKK.",
      "KKKKKWWWWWWK.",
      "KKKKWWWWWWWK.",
      "KKKKWWWWWWWWK",
      "KKKKWWWWWWWWK",
      "KKKWWWWWWWWK.",
      "KKKWWWWWWWWK.",
      "KK.KWWWWWWK..",
      "K...KKKKKK...",
    ],
    eye: [8, 5], mouth: [8, 10],
  },
  human: {
    rows: [
      "....KK.......",
      "...KKKKKKK...",
      ".KKKKKKKKKKK.",
      ".KKKKKKKKKKK.",
      "KKKKKKWWWWKK.",
      "KKKKWWWWWWWK.",
      "KKKWWWWWWWWK.",
      "KKKWWWWWWWWWK",
      ".KKWWWWWWWWWK",
      ".KWWWWWWWWWK.",
      ".KWWWWWWWWWK.",
      "..KWWWWWWWK..",
      "...KKKKKKK...",
    ],
    eye: [8, 5], mouth: [8, 10],
  },
  modern: {
    rows: [
      "....KK.......",
      "...KKKKKKK...",
      ".KKKKKKKKKKK.",
      ".KKKKKKKKKKK.",
      "KKKKKKWWWWKK.",
      "KKWWWWWWWWWK.",
      "KWWKWWWWWWWK.",
      "KWWKWWWWWWWWK",
      ".KWWWWWWWWWWK",
      ".KWWWWWWWWWK.",
      ".KWWWWWWWWWK.",
      "..KWWWWWWWK..",
      "...KKKKKKK...",
    ],
    eye: [8, 5], mouth: [8, 10],
  },
};

// ------------------------------------------------------------------ stages
// Lengths in pixels, angles in degrees from "hanging straight down", positive
// toward the front. step, lift, bob and swing are per walk speed (slow, normal, brisk).
export const STAGES = [
  {
    key: "all-fours", name: "On all fours", head: "primate", wear: "fur", fur: "shade", quad: true, tail: true,
    lean: 80, hunch: 0, open: 0, torso: 12, hipX: 12, thigh: 5.5, shin: 5.5, crouch: 2, legW: 3,
    footNear: 0, footFar: 3, upper: 6, fore: 6.5, handNear: 1, handFar: 4,
    headAt: [0, -9], headHunch: [1, 3], headOpen: [-1, -3],
    step: [2, 3, 4], lift: [1, 2, 2], bob: [0, 0, 1],
  },
  {
    key: "knuckles", name: "Knuckle-walking", head: "primate", wear: "fur", fur: "shade", quad: true,
    lean: 50, hunch: 8, open: 6, torso: 12, hipX: 13, thigh: 6, shin: 6, crouch: 2, legW: 3,
    footNear: 1, footFar: 4, upper: 9.5, fore: 10, handNear: 3, handFar: 6,
    headAt: [-1, -10], headHunch: [1, 3], headOpen: [-1, -2],
    step: [2, 3, 4], lift: [1, 2, 2], bob: [0, 0, 1],
  },
  {
    key: "stick", name: "Upright with a stick", head: "hominid", wear: "fur", fur: "tone",
    lean: 22, hunch: 10, open: 8, torso: 11, hipX: 15, thigh: 7, shin: 6.5, crouch: 1.5, legW: 3,
    footNear: 0, footFar: 3, upper: 7, fore: 7, armFar: [32, 44], farFixed: true,
    headAt: [-4, -12], headHunch: [1, 2], headOpen: [-1, -1],
    step: [2, 4, 5], lift: [1, 2, 3], bob: [0, 1, 1], swing: [8, 16, 24],
  },
  {
    key: "gather", name: "Gathering fruit", head: "hominid", wear: "fur", fur: "tone",
    lean: 11, hunch: 11, open: 7, torso: 11, hipX: 15, thigh: 7, shin: 6.5, crouch: 0.7, legW: 3,
    footNear: -1, footFar: 2, upper: 6.5, fore: 6.5, armFar: [70, 50], armWalk: [6, 22],
    headAt: [-5, -13], headHunch: [1, 2], headOpen: [0, -1],
    step: [2, 4, 6], lift: [1, 2, 3], bob: [0, 1, 1], swing: [8, 18, 26],
  },
  {
    key: "tool", name: "First clothes and a tool", head: "shaggy", wear: "tunic",
    lean: 6, hunch: 12, open: 5, torso: 11, hipX: 17, thigh: 7, shin: 6.5, crouch: 0.3, legW: 3,
    footNear: -1, footFar: 2, upper: 6, fore: 6, armFar: [24, 58], farFixed: true,
    headAt: [-5, -14], headHunch: [1, 2], headOpen: [0, -1],
    step: [2, 4, 6], lift: [1, 2, 3], bob: [0, 1, 1], swing: [8, 18, 26],
  },
  {
    key: "bag", name: "A shirt and a bag", head: "human", wear: "shirt",
    lean: 3, hunch: 13, open: 4, torso: 11, hipX: 17, thigh: 7, shin: 6.5, crouch: 0.2, legW: 3,
    footNear: -1, footFar: 2, upper: 6, fore: 6, armFar: [4, 8], armWalk: [0, 14],
    headAt: [-5, -14], headHunch: [1, 2], headOpen: [0, -1],
    step: [2, 4, 6], lift: [1, 2, 3], bob: [0, 1, 1], swing: [8, 18, 28],
  },
  {
    key: "desk", name: "At a desk with a computer", head: "modern", wear: "jumper",
    lean: 1, hunch: 14, open: 3, torso: 11, hipX: 14, thigh: 7, shin: 6.5, crouch: 0.2, legW: 3,
    footNear: -1, footFar: 2, upper: 6, fore: 6, armFar: [48, 44], armWalk: [0, 14],
    headAt: [-5, -14], headHunch: [1, 2], headOpen: [0, -1],
    step: [2, 4, 6], lift: [1, 2, 3], bob: [0, 1, 1], swing: [8, 18, 28],
  },
];

// Walk timing, in milliseconds per frame, for the three activity states.
export const WALK_MS = [170, 110, 75];

// ------------------------------------------------------------------ skeleton
// Where a two-bone limb bends: the joint between root and tip, on the side given by sign.
function bend(root, tip, a, b, sign) {
  let dx = tip.x - root.x, dy = tip.y - root.y;
  let d = Math.hypot(dx, dy);
  const max = a + b - 0.01;
  if (d > max) { dx *= max / d; dy *= max / d; d = max; }
  const along = (a * a - b * b + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, a * a - along * along));
  const ux = dx / d, uy = dy / d;
  const j1 = P(root.x + ux * along - uy * h, root.y + uy * along + ux * h);
  const j2 = P(root.x + ux * along + uy * h, root.y + uy * along - ux * h);
  return (j1.x - j2.x) * sign >= 0 ? j1 : j2;
}

function skeleton(S, c, anim, frame, speed, arm, farPoseOverride) {
  const walking = anim === "walk";
  const ph = walking ? (2 * Math.PI * frame) / WALK_FRAMES : 0;
  const breath = !walking && [2, 3, 6, 7].includes(frame % IDLE_FRAMES);
  const blink = !walking && frame % IDLE_FRAMES === 5;
  const hunched = c.social === 0, open = c.social === 2;
  const lean = S.lean + (hunched ? S.hunch : open ? -S.open : 0) + (walking && !S.quad ? [0, 2, 5][speed] : 0);
  const bob = walking ? R(S.bob[speed] * Math.abs(Math.sin(ph))) : 0;
  const hip = P(S.hipX, ANKLE_Y - (S.thigh + S.shin) + S.crouch + bob);
  const d = P(Math.sin(rad(lean)), -Math.cos(rad(lean))); // along the spine, toward the head
  const n = P(Math.cos(rad(lean)), Math.sin(rad(lean))); // toward the belly
  const torso = S.torso + (breath && !S.quad ? 1 : 0);
  const top = add(hip, d, torso);
  const shoulder = add(hip, d, torso - 1.5);

  const leg = (phase, restX) => {
    const ankle = P(
      hip.x + (walking ? S.step[speed] * Math.sin(phase) : restX),
      ANKLE_Y - (walking ? S.lift[speed] * Math.max(0, Math.cos(phase)) : 0),
    );
    return { knee: bend(hip, ankle, S.thigh, S.shin, 1), ankle };
  };
  const nearLeg = leg(ph, S.footNear), farLeg = leg(ph + Math.PI, S.footFar);

  let nearArm, farArm;
  if (S.quad) {
    const front = (phase, restX) => {
      const hand = P(
        shoulder.x + restX + (walking ? S.step[speed] * Math.sin(phase) : 0),
        ANKLE_Y - (walking ? S.lift[speed] * Math.max(0, Math.cos(phase)) : 0),
      );
      return { elbow: bend(shoulder, hand, S.upper, S.fore, -1), hand };
    };
    nearArm = front(ph + Math.PI, S.handNear);
    farArm = front(ph, S.handFar);
  } else {
    const fk = ([a, flex]) => {
      const elbow = add(shoulder, P(Math.sin(rad(a)), Math.cos(rad(a))), S.upper);
      return { elbow, hand: add(elbow, P(Math.sin(rad(a + flex)), Math.cos(rad(a + flex))), S.fore) };
    };
    const carry = hunched ? 5 : open ? -4 : 0;
    const swing = walking ? S.swing[speed] * Math.sin(ph) : 0;
    const walkArm = S.armWalk ?? [0, 12];
    // The near arm hangs free on every stage, so it can show the gym trait.
    // The far arm does the work of the stage: stick, fruit, tool, keyboard.
    const nearPose = arm ?? (walking ? [walkArm[0] - swing + carry, walkArm[1] + speed * 8] : [3 + carry, 9]);
    const farPose = farPoseOverride ?? (walking && !S.farFixed ? [walkArm[0] + swing + carry, walkArm[1] + speed * 8] : S.armFar);
    nearArm = fk(nearPose);
    farArm = fk(farPose);
  }

  const off = hunched ? S.headHunch : open ? S.headOpen : [0, 0];
  const headAt = P(R(top.x + S.headAt[0] + off[0]), R(top.y + S.headAt[1] + off[1]));
  return { walking, ph, breath, blink, lean, hip, d, n, torso, top, shoulder, nearLeg, farLeg, nearArm, farArm, headAt };
}

// ------------------------------------------------------------------ materials
function materials(S, dir) {
  const dark = dir === "A" ? "ink" : "dark";
  const far = (c) => (c === "paper" ? "tone" : c === "tone" ? "shade" : dir === "A" ? "shade" : "dark");
  const m = {
    fur: { torso: S.fur, upper: S.fur, fore: S.fur, hand: "paper", leg: S.fur, foot: "paper", shoe: false },
    tunic: { torso: "shade", upper: "paper", fore: "paper", hand: "paper", leg: "paper", foot: "paper", shoe: false },
    shirt: { torso: "paper", upper: "paper", fore: "paper", hand: "paper", leg: "shade", foot: dark, shoe: true },
    jumper: { torso: "tone", upper: "tone", fore: "tone", hand: "paper", leg: "shade", foot: dark, shoe: true },
  }[S.wear];
  return { ...m, dark, far };
}

// ------------------------------------------------------------------ drawing
const DEFAULT = { sleep: 2, weight: 2, activity: 2, social: 1, gym: 1, learning: 0 };

export function drawCharacter(o = {}) {
  const stage = o.stage ?? 6, dir = o.dir ?? "B", anim = o.anim ?? "idle", frame = o.frame ?? 0;
  const c = { ...DEFAULT, ...(o.cond ?? {}) };
  const speed = o.speed ?? c.activity;
  const learning = c.learning ? (o.learningStyle ?? "glasses") : null;
  const S = STAGES[stage];
  const K = skeleton(S, c, anim, frame, speed, o.arm, o.farArm ?? (learning === "book" && !S.quad ? [28, 84] : undefined));
  const M = materials(S, dir);
  const B = dir !== "A"; // area colours on whole details, not on one pixel
  const g = new Grid(CELL, CELL);
  g.record = {};
  const { hip, d, n } = K;
  const along = (x, y) => (x - hip.x) * d.x + (y - hip.y) * d.y; // distance up the spine
  const front = (x, y) => (x - hip.x) * n.x + (y - hip.y) * n.y; // distance toward the belly

  const limb = (a, b, w) => new Mask(CELL, CELL).limb(a.x, a.y, b.x, b.y, w);
  const paintBand = (mask, tip, root, colour, key, from = 2, to = 3.2) => {
    // A band across a limb, between two distances from its tip. In A, one pixel only.
    const len = Math.hypot(root.x - tip.x, root.y - tip.y) || 1;
    const u = P((root.x - tip.x) / len, (root.y - tip.y) / len);
    const hits = [];
    mask.each((x, y) => {
      const t = (x - R(tip.x)) * u.x + (y - R(tip.y)) * u.y;
      if (t >= from && t < to && g.get(x, y) !== "ink") hits.push([x, y]);
    });
    if (!hits.length) return;
    g.layer = "accessory";
    if (B) hits.forEach(([x, y]) => g.set(x, y, colour));
    else {
      hits.sort((p, q) => q[0] - p[0] || p[1] - q[1]);
      g.set(hits[0][0], hits[0][1], colour);
    }
  };

  // -- far side ---------------------------------------------------------
  g.layer = "body";
  if (S.tail) {
    const t = new Mask(CELL, CELL)
      .limb(hip.x - 3, hip.y - 1, hip.x - 6, hip.y - 4, 2)
      .limb(hip.x - 6, hip.y - 4, hip.x - 7, hip.y - 9, 2)
      .limb(hip.x - 7, hip.y - 9, hip.x - 5, hip.y - 12, 2);
    g.stamp(t, S.fur);
  }
  const thighW = S.legW + (S.quad ? 0 : 1) + (c.weight === 0 ? 1 : 0);
  const drawLeg = (L, fill, footFill, dx) => {
    const root = P(hip.x + dx, hip.y);
    const shinMask = limb(L.knee, L.ankle, S.legW);
    const m = limb(root, L.knee, thighW).union(shinMask);
    const ax = R(L.ankle.x), ay = R(L.ankle.y);
    const foot = new Mask(CELL, CELL);
    if (M.shoe) foot.rect(ax - 1, ay, 5, 2);
    else foot.rect(ax - 1, ay + 1, 4, 1);
    g.stamp(m, fill);
    g.stamp(foot, footFill);
    if (!M.shoe) g.set(ax, ay, fill).set(ax - 1, ay, fill).set(ax + 1, ay, fill);
    return shinMask;
  };
  drawLeg(K.farLeg, M.far(M.leg), M.shoe ? M.foot : M.far(M.foot), S.quad ? 0 : 1);

  g.layer = "arms";
  const armW = [2, 3, 4][c.gym], foreW = [2, 2, 3][c.gym];
  const drawArm = (A, upperFill, foreFill, handFill, w1, w2) => {
    const up = limb(K.shoulder, A.elbow, w1);
    const lo = limb(A.elbow, A.hand, w2);
    g.stamp(up, upperFill);
    g.stamp(lo, foreFill);
    const hand = new Mask(CELL, CELL).brush(R(A.hand.x), R(A.hand.y), S.quad ? 3 : w2 === 3 ? 4 : 3);
    if (S.quad) hand.rect(R(A.hand.x) - 1, R(A.hand.y) + 1, 4, 1);
    g.stamp(hand, handFill);
    // Re-join the fills where the outline of the later part cut the earlier one.
    up.each((x, y) => { if (lo.has(x, y)) g.set(x, y, foreFill); });
    return { up, lo };
  };
  drawArm(K.farArm, M.far(M.upper), M.far(M.fore), M.far(M.hand), Math.max(2, armW - 1), 2);
  if (learning === "book" && !S.quad) {
    // Held up in the far hand, in front of the chest.
    g.layer = "accessory";
    const bx = R(K.farArm.hand.x), by = R(K.farArm.hand.y) - 5;
    g.stamp(new Mask(CELL, CELL).rect(bx, by, 4, 5), B ? "learning" : "tone");
    g.set(bx, by + 1, "paper").set(bx, by + 2, "paper").set(bx, by + 3, "paper");
    if (!B) g.set(bx + 2, by + 1, "learning");
  }

  // -- things held in the far hand ----------------------------------------
  g.layer = "body";
  const hand = P(R(K.farArm.hand.x), R(K.farArm.hand.y));
  const holds = !o.farArm && learning !== "book";
  if (S.key === "stick" && holds) {
    g.stamp(new Mask(CELL, CELL).limb(hand.x + 1, hand.y - 15, hand.x + 1, ANKLE_Y + 1, 1), "tone");
    g.stamp(new Mask(CELL, CELL).brush(hand.x, hand.y, 3), M.far(M.hand));
  }
  if (S.key === "gather" && K.walking && holds) {
    g.stamp(new Mask(CELL, CELL).brush(hand.x + 1, hand.y + 2, 3), M.dark);
    g.set(hand.x + 1, hand.y + 2, "shade");
  }
  if (S.key === "tool" && holds) {
    // A hafted stone axe, head up.
    const tip = P(hand.x + 3, hand.y - 10);
    g.stamp(new Mask(CELL, CELL).limb(hand.x, hand.y + 2, tip.x, tip.y, 1), "tone");
    g.stamp(new Mask(CELL, CELL).rect(tip.x - 1, tip.y - 2, 5, 3).rect(tip.x + 3, tip.y + 1, 1, 1), "shade");
    g.stamp(new Mask(CELL, CELL).brush(hand.x, hand.y, 3), M.far(M.hand));
  }

  // -- torso: the silhouette --------------------------------------------
  g.layer = "silhouette";
  // In the body's own axes: v runs up the spine from the hip, u toward the belly.
  // The back is a straight line; weight and gym only move the front profile.
  const T = K.torso;
  const bump = (x) => Math.exp(-x * x);
  const W = [
    { base: 5.0, belly: 3.6, back: 4.5 },
    { base: 4.2, belly: 1.5, back: 4.2 },
    { base: 3.5, belly: 0.2, back: 4.0 },
  ][c.weight];
  const G = [
    { at: 0.2, belly: 1.0, chest: -0.8 },
    { at: 0.3, belly: 0, chest: 0.2 },
    { at: 0.4, belly: -0.4, chest: 1.8 },
  ][c.gym];
  const hunched = c.social === 0 && !S.quad;
  const chestAmp = G.chest + (c.social === 2 ? 0.5 : 0) + (K.breath ? 0.6 : 0) - (hunched ? 0.6 : 0);
  const frontAt = (v) =>
    W.base + Math.max(0, W.belly + G.belly) * bump((v - G.at * T) / 3.2) + chestAmp * bump((v - 0.68 * T) / 2.6);
  const backAt = (v) => W.back + (hunched ? 1.7 * bump((v - 0.8 * T) / 2.6) : 0);
  const vMin = S.wear === "tunic" ? -5.2 : S.quad ? -3.2 : -2.4, vMax = T + (S.quad ? 1.5 : 2.5);
  const torso = new Mask(CELL, CELL);
  for (let y = 0; y < CELL; y++)
    for (let x = 0; x < CELL; x++) {
      const v = along(x, y), u = front(x, y);
      if (v < vMin || v > vMax) continue;
      const e = Math.min(v - vMin, vMax - v);
      const round = S.wear === "tunic" && v < 0 ? 0 : e < 1 ? 1.6 : e < 2 ? 0.6 : 0;
      if (u >= -(backAt(v) - round) && u <= frontAt(v) - round) torso.add(x, y);
    }
  g.stamp(torso, M.torso);
  if (S.wear === "tunic") {
    torso.each((x, y) => {
      if (!torso.has(x, y + 1) && x % 2 === 0) g.set(x, y, "ink");
    });
  }

  // Belly marks (gym): a fold when soft, two ticks when defined.
  g.layer = "arms";
  const frontRow = (s0, s1) => {
    const hits = [];
    torso.each((x, y) => { const s = along(x, y); if (s >= s0 && s < s1) hits.push([x, y, front(x, y)]); });
    return hits.sort((p, q) => q[2] - p[2]);
  };
  if (c.gym === 0) frontRow(0.8, 1.6).slice(1, 3).forEach(([x, y]) => g.set(x, y, "ink"));
  if (c.gym === 2) {
    frontRow(2.2, 3.0).slice(1, 3).forEach(([x, y]) => g.set(x, y, "ink"));
    frontRow(4.4, 5.2).slice(1, 3).forEach(([x, y]) => g.set(x, y, "ink"));
  }

  // Waist band (weight).
  g.layer = "accessory";
  const belt = frontRow(2.8, 4.0).filter(([x, y]) => g.get(x, y) !== "ink" || !B);
  if (B) frontRow(2.8, 4.0).forEach(([x, y]) => g.set(x, y, "body"));
  else if (belt.length) g.set(belt[0][0], belt[0][1], "body");

  g.layer = "body";
  if (S.key === "bag") {
    const s = P(R(K.top.x) + 2, R(K.top.y) + 2), b = P(R(hip.x) - 5, R(hip.y) - 3);
    g.line(s.x, s.y, b.x + 3, b.y, "ink");
    g.stamp(new Mask(CELL, CELL).rect(b.x - 1, b.y, 5, 5), M.dark === "ink" ? "shade" : "dark");
    g.set(b.x + 1, b.y + 1, "paper");
  }

  // -- near leg ----------------------------------------------------------
  const shin = drawLeg(K.nearLeg, M.leg, M.foot, S.quad ? 0 : -1);
  if (S.wear === "tunic") {
    // The hem stays over the thigh.
    torso.each((x, y) => {
      if (along(x, y) < 0.5) g.set(x, y, !torso.has(x, y + 1) && x % 2 === 0 ? "ink" : M.torso);
    });
    torso.each((x, y) => {
      if (along(x, y) < 0.5)
        for (const [i, j] of [[1, 0], [-1, 0], [0, 1]]) if (!torso.has(x + i, y + j)) g.set(x + i, y + j, "ink");
    });
  }
  paintBand(shin, K.nearLeg.ankle, K.nearLeg.knee, "activity", true, M.shoe ? 1 : 2, M.shoe ? 2.2 : 3.2);

  // -- head ---------------------------------------------------------------
  g.layer = "body";
  const H = HEADS[S.head];
  const hx = K.headAt.x, hy = K.headAt.y;
  const before = new Grid(CELL, CELL).blit(g);
  g.art(H.rows, { K: "ink", F: S.fur ?? "tone", W: "paper" }, hx, hy);
  // Neck band (social): the torso pixels that touch the head from below or behind.
  g.layer = "accessory";
  const collar = [];
  for (let y = 0; y < CELL; y++)
    for (let x = 0; x < CELL; x++) {
      if (!torso.has(x, y) || g.get(x, y) === "ink" || before.get(x, y) !== g.get(x, y)) continue;
      const rx = x - hx, ry = y - hy;
      const touches = [[0, -1], [1, 0], [-1, 0]].some(([i, j]) => {
        const ch = H.rows[ry + j]?.[rx + i];
        return ch && ch !== ".";
      });
      if (touches && !(H.rows[ry]?.[rx] && H.rows[ry][rx] !== ".")) collar.push([x, y]);
    }

  // Eyes (sleep), and the gaze that drops when hunched.
  g.layer = "eyes";
  const ex = hx + H.eye[0], ey = hy + H.eye[1] + (c.social === 0 ? 1 : 0);
  const glasses = learning === "glasses";
  if (K.blink) g.set(ex, ey + 1, "ink").set(ex + 1, ey + 1, "ink");
  else if (c.sleep === 0) g.set(ex - 1, ey, "ink").set(ex, ey, "ink").set(ex + 1, ey, "ink").set(ex, ey + 1, "ink");
  else g.set(ex, ey, "ink").set(ex, ey + 1, "ink");
  const bag = B ? ["sleep", "sleep"] : ["shade", "shade"];
  if (c.sleep === 1) g.set(ex, ey + 2, B ? bag[1] : "sleep").set(ex + 1, ey + 2, bag[1]);
  if (c.sleep === 0) {
    g.set(ex - 1, ey + 2, bag[0]).set(ex, ey + 2, B ? bag[0] : "sleep").set(ex + 1, ey + 2, bag[0]);
    if (!glasses) g.set(ex, ey + 3, bag[0]).set(ex + 1, ey + 3, bag[0]);
  }

  g.layer = "posture";
  if (H.nostril) g.set(hx + H.nostril[0], hy + H.nostril[1], "ink");
  if (c.social === 2) g.set(hx + H.mouth[0], hy + H.mouth[1], "ink").set(hx + H.mouth[0] + 1, hy + H.mouth[1], "ink");
  if (c.social === 0) g.set(hx + H.mouth[0] + 1, hy + H.mouth[1], "ink");

  // Glasses (learning): a square lens round the eye and a temple to the ear.
  g.layer = "accessory";
  if (glasses) {
    const fc = B ? "learning" : "ink";
    for (let i = -2; i <= 2; i++) g.set(ex + i, ey - 1, fc).set(ex + i, ey + 3, fc);
    for (let j = -1; j <= 3; j++) g.set(ex - 2, ey + j, fc).set(ex + 2, ey + j, fc);
    for (let i = 3; i <= 6; i++) g.set(ex - i, ey, fc);
    if (!B) g.set(ex + 2, ey - 1, "learning");
  }

  // -- near arm ------------------------------------------------------------
  g.layer = "arms";
  const arm = drawArm(K.nearArm, M.upper, M.fore, M.hand, armW, foreW);
  if (c.gym === 2 && !S.quad) {
    // A short line under the shoulder: the arm has a shape.
    const mid = add(K.shoulder, P(K.nearArm.elbow.x - K.shoulder.x, K.nearArm.elbow.y - K.shoulder.y), 0.55);
    const side = P(-(K.nearArm.elbow.y - K.shoulder.y), K.nearArm.elbow.x - K.shoulder.x);
    const len = Math.hypot(side.x, side.y) || 1;
    g.set(R(mid.x - (side.x / len) * 1), R(mid.y - (side.y / len) * 1), "ink");
  }
  paintBand(arm.lo, K.nearArm.hand, K.nearArm.elbow, "gym", true, S.quad ? 2 : 1.5, S.quad ? 3.6 : 3.5);

  // The neck band goes over the shoulder.
  g.layer = "accessory";
  if (B) collar.forEach(([x, y]) => g.set(x, y, "social"));
  else if (collar.length) {
    collar.sort((p, q) => q[0] - p[0]);
    g.set(collar[0][0], collar[0][1], "social");
  }

  // -- breath puff (activity) ----------------------------------------------
  g.layer = "accessory";
  const mouth = P(hx + H.rows[0].length, hy + H.mouth[1]);
  const puffAt = o.puff ?? (K.walking && speed === 0 ? [null, 0, 1, 2, null, null, null, null][frame % 8] : null);
  if (puffAt !== null && puffAt !== undefined) {
    const px = mouth.x + 1 + puffAt * 2, py = mouth.y - puffAt;
    const puff = new Mask(CELL, CELL);
    if (puffAt === 0) puff.rect(px, py, 2, 1);
    if (puffAt === 1) puff.rect(px, py - 1, 2, 2);
    if (puffAt === 2) puff.rect(px, py - 1, 3, 2).add(px + 1, py - 2);
    g.stamp(puff, "paper", "ink");
  }

  // -- speech bubble (learning, alternative) -------------------------------
  let bubble = null;
  if (learning === "bubble") {
    const word = o.word ?? "yes";
    const w = textWidth(word) + 4;
    bubble = new Grid(w, 10);
    bubble.layer = "accessory";
    const fc = B ? "learning" : "ink";
    bubble.stamp(new Mask(w, 10).rect(1, 1, w - 2, 7), "paper", fc);
    bubble.set(0, 0, null).set(w - 1, 0, null).set(0, 8, null).set(w - 1, 8, null);
    bubble.set(3, 8, "paper").set(2, 8, fc).set(4, 8, fc).set(3, 9, fc).set(2, 9, fc);
    text(bubble, word, 2, 2, "ink");
    if (!B) bubble.set(2, 2, "learning");
  }

  return { grid: g, passes: g.record, bubble, anchors: { head: K.headAt, mouth, hip: P(R(hip.x), R(hip.y)), hand } };
}

// The sprite with its speech bubble placed in front of the head, a little above
// the mouth. `headroom` adds rows above the cell when the bubble needs them.
export function withBubble(result, headroom = 0) {
  const g = new Grid(CELL, CELL + headroom);
  g.blit(result.grid, 0, headroom);
  if (result.bubble) {
    const b = result.bubble;
    const x = Math.min(g.w - b.w, result.anchors.head.x + 13);
    const y = Math.max(0, result.anchors.head.y + headroom - 4);
    g.blit(b, x, y);
  }
  return g;
}

// ------------------------------------------------------------------ props
// What stands beside the character in its idle pose: the tree and the desk.
// Drawn in the same 48 x 48 cell, behind the character.
export function drawProp(stage, dir = "B") {
  const g = new Grid(CELL, CELL);
  g.layer = "prop";
  const S = STAGES[stage];
  const line = "shade";
  const dark = dir === "A" ? "ink" : "dark";
  if (S.key === "gather") {
    // A fruit tree: a thin trunk, a low branch with one fruit within reach, a wide crown.
    g.rect(41, 14, 2, 30, line).rect(40, 42, 1, 2, line).rect(43, 42, 1, 2, line);
    g.line(41, 22, 36, 17, line).line(36, 17, 32, 17, line).line(43, 20, 45, 16, line);
    const crown = new Mask(CELL, CELL).disk(33, 8, 3.6).disk(38, 5, 4.6).disk(43, 6, 4.2).disk(45, 11, 2.4).disk(36, 11, 3.4).disk(41, 11, 3.6);
    g.stamp(crown, "tone", line);
    g.rect(36, 3, 3, 1, "mist").rect(32, 7, 2, 1, "mist").rect(41, 4, 3, 1, "mist").rect(37, 9, 2, 1, "mist");
    for (const [x, y] of [[35, 6], [43, 8], [39, 11], [33, 11]]) g.rect(x, y, 2, 2, dark);
    g.stamp(new Mask(CELL, CELL).rect(31, 18, 2, 2), dark, "ink");
  }
  if (S.key === "desk") {
    // A standing desk: the top, two legs, a keyboard and a screen on a foot.
    g.stamp(new Mask(CELL, CELL).rect(24, 26, 22, 1), "tone", line);
    g.stamp(new Mask(CELL, CELL).rect(27, 28, 1, 15), "tone", line);
    g.stamp(new Mask(CELL, CELL).rect(43, 28, 1, 15), "tone", line);
    g.stamp(new Mask(CELL, CELL).rect(35, 12, 9, 8), "paper", dark);
    g.rect(37, 14, 5, 1, "tone").rect(37, 16, 3, 1, "tone").rect(37, 18, 4, 1, "tone");
    g.rect(39, 21, 1, 3, line).rect(37, 24, 5, 1, line);
    g.stamp(new Mask(CELL, CELL).rect(26, 24, 5, 1), "tone", line);
  }
  return g;
}

// Character over its prop (idle) or alone (walk), as one 48 x 48 cell.
export function drawCell(o = {}) {
  const g = new Grid(CELL, CELL);
  if ((o.anim ?? "idle") === "idle" && o.prop !== false) g.blit(drawProp(o.stage ?? 6, o.dir ?? "B"));
  const r = drawCharacter(o);
  g.blit(r.grid);
  if (o.ground !== false) for (let x = 0; x < CELL; x++) if (g.get(x, GROUND_Y) === null) g.set(x, GROUND_Y, "ground");
  return g;
}

export const PRESETS = {
  bad: { sleep: 0, weight: 0, activity: 0, social: 0, gym: 0, learning: 0 },
  average: { sleep: 1, weight: 1, activity: 1, social: 1, gym: 1, learning: 1 },
  great: { sleep: 2, weight: 2, activity: 2, social: 2, gym: 2, learning: 1 },
};
