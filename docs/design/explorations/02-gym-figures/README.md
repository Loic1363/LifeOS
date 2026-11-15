# Design exploration 02 — Gym figures

Three visual styles for the small animated figure that will show each exercise of the Gym section. The same original character performs the same six exercises in each style. Nothing in the application was changed.

| Style | Sheet 1600×1000 | Close-up 480 px, ×2 |
|---|---|---|
| A — Line | `style-a.png` | `style-a-detail.png` |
| B — Print | `style-b.png` | `style-b-detail.png` |
| C — Silhouette | `style-c.png` | `style-c-detail.png` |

- `preview.html`: the three styles animated side by side, at 240 px and at 64 px. Open it in a browser; it loads nothing from the network.
- `in-context.png`: style B in a routine row at 64 px and in a "Now doing" card at 240 px, laid out with the Today direction A rules.
- `figures/`: the 18 figures as self-contained animated SVG files (`a-pushup.svg` … `c-crunch.svg`), 8 to 13 KB each.
- `tools/build.mjs` generates the figures and the pages; `tools/shoot.mjs` takes the screenshots. Both are plain Node.js with no dependency. They are kept because the estimate at the end relies on them.

**Recommendation: style B**, with a simplified drawing at 64 px. Reasons and effort are at the end.

## What the three share

- **The character.** A jointed paper puppet seen in profile: fifteen rigid parts that turn on their joints, and nothing else. Its head is a rounded square, the shape LifeOS already uses to mark an area. The face is one short dash for an eye. It wears a headband, a sleeveless top, shorts and plain shoes.
- **A little wit.** The eye stays level at rest and tilts by 14° into a frown at the hardest point of each repetition. Nothing else in the figure comments on the effort.
- **One rig, three renderings.** Shapes, joints and motion are identical in A, B and C. Only stroke and fill rules differ, so the comparison is about style alone.
- **Colour.** Greys and near-black from the existing tokens on a white page. The headband is the only coloured detail, in the candidate Gym accent.
- **Box.** Every figure is drawn in a 240-unit square. A standing figure is 213 units tall; a lying one is about 210 units long. "Unit" below means 1/240 of the box, so one unit is 1 px at 240 px and 0.27 px at 64 px.
- **Animation.** CSS keyframes inside each SVG, no script and no library. Only `transform` is animated: rotations on the joints, translations on the hip and the shoulder, and one 4.5 % scale on the chest for the plank's breathing. Opacity is not used.
- **Reduced motion.** The animation rules sit inside `@media (prefers-reduced-motion: no-preference)`. Without them the figure shows the pose written in its SVG attributes, which is the hardest position: bottom of the push-ups and the squat, top of the curl and the crunch, the hold for the plank.
- **Tokens.** Each SVG exposes `--gf-ink`, `--gf-paper`, `--gf-accent`, `--gf-ground` and `--gf-sw` (stroke width); B adds `--gf-tone`, `--gf-shade`, `--gf-dark`. A component only has to map them to the design tokens, including for a dark theme.

### Timing

One repetition per loop: move to the hard position, hold briefly, return, rest briefly.

| Exercise | Loop | To the hard position | Hold | Return | Rest |
|---|---|---|---|---|---|
| Push-up | 2.0 s | 0.92 s down | 0.12 s | 0.80 s up | 0.16 s |
| Elevated push-up | 2.0 s | 0.92 s down | 0.12 s | 0.80 s up | 0.16 s |
| Bodyweight squat | 2.2 s | 1.01 s down | 0.13 s | 0.90 s up | 0.15 s |
| Dumbbell biceps curl | 2.0 s | 0.80 s up | 0.16 s | 0.88 s down | 0.16 s |
| Crunch | 1.8 s | 0.76 s up | 0.14 s | 0.76 s down | 0.14 s |
| Plank | 2.4 s | held: the hips rise 1.8 units, the chest swells 4.5 %, the head nods 2°, then all return |

Each movement eases in and out. The easing is built into the keyframes and not written as the CSS keyword `ease-in-out`: hands and feet that stay planted need exact intermediate poses, so each loop has 21 keyframes with the ease-in-out curve already applied, and the browser interpolates linearly between them. The planted hands and feet do not slide.

### How the character stays original

This applies to all three styles; each style section adds what is specific to it.

- It was built from geometry for this project: capsules for the limbs, a bean for the chest, a rounded square for the head. No existing drawing was used as a model.
- No face beyond one dash, no mouth, no nose, no hair or hairstyle, no gloves, no logo, no costume. The clothes are the generic ones of an exercise leaflet.
- Every pose comes from the technique of the exercise. There is no victory pose, wave, thumbs-up or other signature gesture.
- The headband is a plain sweatband with no knot and no trailing ends.
- Two family resemblances are unavoidable and generic: public exercise pictograms, and the wooden artist's mannequin. A block-shaped head also exists on several toy figures; this one differs by being a flat rounded square in profile with no stud, no printed face and an organic body.
- This is my own judgement from the drawing. I did not run an image search against existing mascots; a quick one by the project lead before the character ships would close the question.

### Gym area colour, candidate

**Moss green `#6f9d0e`**, edge `#4d6f06`, tint `#f6fbe9`.

| Against | Contrast | Colour distance (ΔE) |
|---|---|---|
| Raised surface `#ffffff` | 3.23 : 1 | |
| Canvas `#fcfbfc` | 3.13 : 1 | |
| Sidebar `#f7f7f7` | 3.01 : 1 | |
| Ink `#141414` (headband on the silhouette) | 5.71 : 1 | |
| Body `#ef6818` | 1.02 : 1 | 83 |
| Sleep `#664af8` | 1.67 : 1 | 170 |
| Activity `#139c7e` | 1.07 : 1 | 54 |
| Heart `#bf59c6` | 1.19 : 1 | 134 |
| Drinks `#136cb2` | 1.70 : 1 | 111 |
| Social `#f20575` | 1.29 : 1 | 127 |
| Learning `#b98600` | 1.00 : 1 | 45 |
| Positive green `#177245` (delta numbers) | 1.84 : 1 | 45 |

- Against the surfaces it sits where Learning gold does (3.24 : 1 on white): enough for a square or a headband, not for text. The edge `#4d6f06` is for text and links: 5.54 : 1 on the tint, 5.85 : 1 on white.
- The area colours have nearly the same lightness, so the contrast ratios between them are all close to 1; hue is what separates them. ΔE (CIE76) measures that. The candidate is at least 45 away from every existing colour, where Learning gold is 38 away from Body orange.
- Runner-up: cyan `#0c98b4`, 3.41 : 1 on white, but only 35 away from both Activity and Drinks.
- Activity is already a green. If Gym and Activity squares end up side by side in the sidebar, that is the pair to look at.

---

## Style A — Line

**Idea.** A pen drawing: every part is an outline of one weight. The nearest to the Solar Linear icons already in the interface.

**Stroke and fill.**
- Ink `#141414`, 2.5 units, round joins and caps, the same weight on every part.
- The dumbbell is the only solid ink shape. The headband is filled with the accent.
- The ground is a 1.5 unit line in `#d0d0d0`.
- One departure from "no fill": each part is filled with the page colour, so that a near limb hides the far one behind it. On a tinted surface `--gf-paper` must be set to that surface.

**Animation.** The shared timing. Because nothing is filled, the joints show as small arcs where two outlines cross, which makes the mechanics easy to follow.

**Originality.** As above. A has the least to recognise: a contour and a headband.

**Scales well.** 120 px and above. Light on the page, close to the existing icon language.

**Does not scale well.** At 64 px an arm is 4 px wide and its two outlines merge. The small version doubles the stroke to 5 units (1.3 px) and drops the far arm and leg; it stays readable but turns into a bold stick drawing, a different picture from the large one. Two legs in outline also give three or four parallel lines at any size.

---

## Style B — Print

**Idea.** A 1950s instruction leaflet printed in black and one grey: ink line, paper left bare for the skin, flat tone for the clothes and the far side, one hatch.

**Stroke and fill.**
- Outline: ink, 1.7 units.
- Skin and head: page colour. Top: `#dcdcdc`, the existing illustration tone. Far arm and far leg: `#b8b8b8`. Shoes and dumbbell: `#3a3a3a`.
- Shorts: a 45° ink hatch, 4 unit pitch, 1.15 unit lines. It is the only texture, and it rides with the part it is on.
- Headband: accent, with the ink outline.
- The stool of the elevated push-up uses the two greys.

**Animation.** The shared timing. The grey far limbs separate from the near ones as they move, so depth reads without perspective.

**Originality.** As above. The tone scheme (bare paper, one grey, one hatch) is a printing convention, not a character's look.

**Scales well.** 120 px and above, where the hatch and the two greys read as intended. It is the style closest to the brief's mood, and the one where the character has the most presence. The greys are the ones the charts already use.

**Does not scale well.** At 64 px the hatch pitch is about 1 px and turns to noise. The small version therefore changes three things: outline 3.6 units (1 px), shorts in flat `#b8b8b8`, far arm and leg dropped. With those it reads at 64 px (see `in-context.png`), less sharply than C. The hatch also needs one `<pattern>` per SVG, the only part of any style that is not plain paths.

---

## Style C — Silhouette

**Idea.** A cut-out in near-black. The parts are the same, but each keeps a thin line of page colour around it, so every joint and every overlap shows as white negative space.

**Stroke and fill.**
- Every part: ink `#141414`.
- Keyline: 2.4 units of page colour around each part, at every size.
- Eye: page colour. Headband: accent, 5.71 : 1 on the ink.
- Ground: a 1.4 unit ink line. Stool: solid ink.
- Like A, it needs `--gf-paper` to match the surface it sits on.

**Animation.** The shared timing. The white lines at the joints open and close as the limbs fold, which is where this style is most alive.

**Originality.** As above. A silhouette is the most generic rendering; the square head and the keylines are what keep it from being a standard pictogram.

**Scales well.** Everything. It is the clearest of the three at 64 px with no change other than dropping the far limbs, and it is the simplest SVG.

**Does not scale well.** Upwards, in this interface. At 240 px it is the darkest object on a page that is otherwise hairlines and light text; in a "Now doing" card it competes with the large figures and the black button. The character also loses its face and reads as a sign, calm but no longer witty.

---

## Recommendation

**Style B, with its simplified drawing below about 100 px.**

- It is the style the brief describes: ink line, flat fills, mid-century print. A is half of it and C is another idea.
- The large "Now doing" figure is where someone looks while exercising, and B is the best of the three there: light enough for the page, with enough tone to feel drawn.
- Its weakness is the 64 px row, and the fix is a rule, not a second drawing: the same SVG with three CSS changes. The generator already produces it.
- It uses only greys that are tokens today.

When to choose otherwise:

- **C** if the figures will mostly be seen small, in lists. It is the fallback I would take without regret.
- **A** if the Gym pages should stay as quiet as the rest of LifeOS and the figure is only an aid. It is the weakest at 64 px.

## Effort for about 25 exercises in style B

Six exist. Nineteen more:

| Work | Scope | Rough effort |
|---|---|---|
| Exercises the profile rig already covers | About 12: lunge, glute bridge, wall sit, calf raise, leg raise, reverse crunch, superman, bent-over row, overhead press, triceps kickback, chair dip, deadlift. Each is one pose function of 10 to 20 lines, then a visual check. | 1.5 to 2 days |
| Independent far limbs | Needed for alternating exercises (mountain climber, bird-dog, bicycle crunch, alternating lunge). Today the far side copies the near side, except the far arm. | 0.5 day, then about 4 exercises in 0.5 day |
| A front-view rig | Needed for the exercises that cannot be read in profile: lateral raise, jumping jack, side plank. New shapes for the chest, pelvis and head; the limbs are reused. | 1.5 days, then about 3 exercises in 0.5 day |
| Component | A React component with the tokens, the size rule, reduced motion, tests, and a page in the style guide. | 1 day |
| Review with the project lead | One round on the poses. | 0.5 day |

About 6 working days for all 25; about 4 if the front-view exercises wait. The uncertain part is the front view: it is a second drawing of the character, and it should be approved on one exercise before the others are made.

## Limits of this exploration

- **Browser.** Checked in headless Microsoft Edge 157 only: the animation running (462 animations on the preview page), paused mid-loop to confirm the hands and feet stay planted, and under reduced motion (0 animations, every figure on its hardest position). Not checked in Firefox or Safari.
- **Sheets.** Figures are at their 240 px scale, but each frame shows only the part of the box the figure uses (228 px wide for the lying exercises, 152 px for the standing ones), so that four frames fit. The frames are taken at 0, 25, 50 and 75 % of the loop.
- **Curl.** In strict profile a palms-up curl shows the dumbbell end-on, as a disc. It is drawn in the neutral ("hammer") grip so that the dumbbell is recognisable. Only the near arm curls; the far arm hangs without a weight.
- **Crunch.** The torso has one joint at the waist, so the upper back lifts as a block instead of curling.
- **Push-up and plank.** The shoe is rigid, so the figure rests on the tip of the toe.
- **Mock.** The routine, the sets, the week goals and the "Log set" button in `in-context.png` are invented to place the figure; they are not a proposal for the Gym page.
- **Font.** `preview.html` embeds the Onest files from `node_modules/@fontsource/onest`, which is why it weighs 217 KB.
