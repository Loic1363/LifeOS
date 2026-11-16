# Design exploration 05 — Character, detailed vector

Three vector renderings of the character of the future "Milestones · Character" page: one adult man, three-quarter front view, whose scene and clothes follow the level and whose body, face and posture follow the last weeks of data. It replaces the pixel character of exploration 04; the page layout, the badges, the trait rules and the XP curve of exploration 04 are kept. Nothing in the application was changed.

| Direction | Six stages | Traits on stage 3 |
|---|---|---|
| A — Ink | `direction-a.png` | `conditions-a.png` |
| B — Flat editorial | `direction-b.png` | `conditions-b.png` |
| C — Soft cel | `direction-c.png` | `conditions-c.png` |

- `expressions.png`: the face of direction C at 3× its size on the page, four moods by three sleep states, with the three gazes and the glasses.
- `colour-progress.png`: the same man, pose and room at levels 1, 4, 8, 13, 18 and 24, with every material at every level and the skin ramps.
- `in-context.png`: direction C in the "Milestones · Character" page at 1920 × 1080, with the layout and the badges of exploration 04.
- `preview.html`: the three directions animated, a switch for a bad, an average and a great month, a level slider, and each trait on its own. One file of 133 KB with the generator inside it; nothing is loaded from the network.
- `tools/`: the generator. `geom.mjs` (paths and items), `palette.mjs` (colours by level), `style.mjs` (the three renderings and the idle loop), `character.mjs` (the layers of the man), `scenes.mjs` (the six scenes), `figure.mjs` (assembly, and replacement of layers by files), `build.mjs` (sheets and preview), `shoot.mjs` (screenshots, taken from exploration 02). Plain Node.js, 1,430 lines, no dependency.

To regenerate: `node tools/build.mjs <work-dir>`, then `node tools/shoot.mjs <temporary-profile-dir> <work-dir>/jobs.json`. Both directories are scratch.

**Recommendation: direction C**, with the generator kept as the rig and an illustrator, or a pass by hand, on the parts named at the end. Reasons, open questions and effort are at the end.

I kept the split proposed in the brief. One thing to know when comparing: the three directions share one geometry. Only stroke, fill and shading rules differ, as in exploration 02, so the comparison is about rendering alone. B is therefore not a redrawn "editorial" character with its own shapes; it is the same drawing in flat blocks.

## What the three share

### The man

He is 430 units tall in a picture of 360 × 540, so 300 px tall when the picture is 250 px wide (the direction sheets) and 387 px in the mock page. He is about 5.3 heads tall: the head is drawn 8 % larger than life so that the face reads. He turns slightly to his left; his right side is the near side, his left arm is half hidden behind him, and the far eye, the nose and the mouth sit off-centre as they do in a three-quarter view.

The detail asked for, in numbers: the pixel man was 41 pixels tall and 426 pixels in all, with one eye of 1 × 2 pixels, no nose and no mouth at rest. This one is drawn from about 65 to 90 shapes and lines depending on his clothes and his month, 17 or 18 of them in the face (two eyes with white, iris, pupil and light, lids, brows, nose, nostril, mouth, the shadows), and stands in a scene of 49 to 76 more. That is roughly ten times the resolution in each direction.

### Two layers of meaning

**Stage, from the level, never lost.** Six stages, told by the scene and by his clothes and grooming:

| | Scene | Clothes | From level | Total XP | At about 95 XP a day |
|---|---|---|---|---|---|
| 1 | A cluttered room: a mattress on the floor, a box as a table, a bare bulb | worn hoodie, joggers; hair uncombed, stubble | 1 | 0 | day 1 |
| 2 | The same room, tidied: the bed made, a desk and a lamp, a shelf | sweatshirt, joggers; hair cut, shaved | 4 | 1,500 | 2 weeks |
| 3 | A studio with plants: a big window, a sideboard, a print | T-shirt, jeans | 8 | 7,000 | 2.5 months |
| 4 | A home office: a desk and a screen, a bookcase, a pinboard | shirt tucked in, chinos, a belt | 13 | 19,500 | 7 months |
| 5 | A flat with a balcony: glass doors, the city and the hills | jumper over a shirt | 18 | 38,250 | 1 year 1 month |
| 6 | A house with a garden: his own door, a tree, a path | jacket over a T-shirt | 24 | 69,000 | 2 years |

The curve is that of exploration 04 (250 × L XP from level L to L + 1). Only the stage thresholds are new, because there are six stages instead of seven. The pace is the same estimate as before, not a measurement.

**Condition, from the last weeks, reversible.** The trait rules of exploration 04 are unchanged; what each trait draws is new:

| Trait | Worst | Middle | Best |
|---|---|---|---|
| Sleep | heavy shadows, lids at 60 % | light shadows, lids at 90 % | no shadows |
| Weight | wider waist and hips, a belly line, fuller jaw and neck | middle | narrower waist, leaner jaw |
| Activity | 5.6 s breath with a sigh, slow sway | 4 s breath, steady | 2.8 s breath, a light bounce, running shoes |
| Social | shoulders drawn in and raised, trunk and head leaning, eyes down | upright, looking where he faces | chest open, chin up, eyes on the viewer |
| Gym | sloped narrow shoulders, thin arms | middle | wider squarer shoulders, thicker arms, a chest line |
| Learning | no glasses | | glasses |

**Mood** is not a seventh trait: it is the average of the six, each brought to 0..1. Under 0.34 he is tired, under 0.6 neutral, under 0.85 content, above that confident. Mood moves the brows and the mouth. The lids take the lowest of what mood, sleep and gaze ask, so a tired man with bad nights is drawn once, not twice (`expressions.png`).

### One place per area

Kept from exploration 04, with the places of the brief. The six marks are the only saturated colours on him, at every level.

| Area | Place | What it shows |
|---|---|---|
| Sleep `#664af8` | under the eyes | the shadows, mixed into the skin at 42 % or 78 %; absent when rested |
| Body `#ef6818` | the waist: the hem of the top, or the belt when the top is tucked in | it is longer on a wider waist |
| Activity `#139c7e` | the laces; the sole as well on running shoes | |
| Social `#f20575` | the collar: the neck trim, or the shirt collar | |
| Gym `#6e9d0e` | a band on the near wrist | |
| Learning `#b98600` | the frame of the glasses | present or absent |

### Colour as progress

Every material has a grey value and a full value, and the level decides the mix. Colour arrives material by material, in the order of the brief: the man first, then what he wears, then what he owns, then the room.

| Material | Colour arrives between levels |
|---|---|
| Skin | 1 and 8 |
| Hair, eyes | 2 and 8 |
| Top | 4 and 12 |
| Trousers, belt | 6 and 13 |
| Shoes | 8 and 14 |
| Plants | 10 and 17 |
| Wood | 11 and 18 |
| Fabric, metal | 13 and 19 |
| Floor | 15 and 21 |
| Walls | 16 and 22 |
| Sky and glass | 17 and 23 |
| The far distance, grass, roof | 18 and 24 |

Each level adds one equal step to every material whose window is open, so almost every level-up changes something that can be named. The mock page uses it in the level-up list: "Level 12, his T-shirt reached full colour". At level 1 the skin already has one eighth of its colour: greyish, not grey.

**The muted-to-full ramp, and why.**
- The mix is done in OKLab, not in RGB, so half-way values keep their lightness and do not turn muddy.
- Full colour is deliberately modest. Measured as OKLab chroma, the strongest clothes and skin reach 0.093 in C and 0.102 in B, the strongest scenery 0.094 in C, and A is paler still (0.057). The area colours run from 0.116 (Activity) to 0.248 (Social). So even at level 24 the six area marks remain the most saturated things in the picture, and colour keeps its meaning: an area, never decoration.
- Clothes avoid the hues of the marks next to them: no orange top over the orange waist, no green cuff beside the green wristband except the jacket of stage 6, which is dark enough to hold it.
- Scenery stays pale at every level, so the man is always the darkest thing in the picture.

**The skin ramp.** Grey `#c9c5c1` to the default tone `#e3a783`, in eight steps (`#cdc1b9` at level 1). Each skin colour has three derived tones: one flat shade (lightness −0.085), one light rim (+0.075), one line tone (−0.36). Five end tones are proposed, from `#eebd9f` to `#6e452e`; the end tone is one setting and the default is the one drawn. The grey start has the lightness of the light tone (0.83), close to the default (0.78), so the face keeps its contrast while it warms. For the two darkest tones the ramp also darkens a lot on the way; a darker grey start for them would be better and is not drawn.

### Layers and the asset contract

A picture is assembled from named layers in one coordinate system. A layer is a list of shapes, lines and area marks; a rendering turns that list into SVG. Colours are never written in a layer: every paint is a CSS variable set on the root (`--skin`, `--skin-s` shade, `--skin-h` rim, `--skin-l` line, and the same four for hair, top, top2, bottom, belt, shoe, sole and each scenery material, plus `--paper`, `--ink` and `--a-sleep` … `--a-learning`). That is what lets the level recolour a picture without redrawing it.

**Frame.** viewBox `0 0 360 540`. The wall meets the floor at y = 440. He stands on y = 492 and covers about x 105 to 255.

**Anchors**, fixed for every variant of every layer:

| Anchor | Point | Used by |
|---|---|---|
| Ground | 182, 492 | shoes, shadow, bounce, lean |
| Hips | 182, 306 | pivot of the upper body; top of the trousers at y = 294 |
| Neck | 184, 168 | pivot of the head; neck opening of every top from 168, 174 to 201, 174 |
| Shoulders | 128, 195 and 232, 195 | pivots of the arms |
| Wrists | 125, 320 and 233.6, 320 | cuff, wristband, hands |
| Eyes | 178.5, 122.6 and 203.5, 122.6 | eyes, shadows, glasses; the blink closes on y = 123 |
| Mouth | 192, 148.5 | mouth |
| Collar, waist | 186, 181 and 184, 308 | the Social and Body marks |
| Ankles | 158, 462 and 209, 458 | hems, shoes |

**Layers**, back to front, with the variants the generator draws. The variant is the file name; the most significant part comes first.

| Layer | Variants | Name of a variant |
|---|---|---|
| `scene` | 6 | `1` … `6` |
| `shoes` | 4 | `worn`, `plain`, `smart`, `run` (laces and running sole carry the Activity mark) |
| `legs` | 9 | cut and weight: `jog-w0`, `jeans-w1`, `chino-w2` |
| `top-back` | 1 | `hoodie` (the hood behind the neck) |
| `arm-far`, `arm-near` | 54 each | outfit, gym, weight: `tee-g2-w1`. The hand is part of the arm; the near arm carries the Gym mark |
| `neck` | 3 | `w0` … `w2` |
| `torso` | 54 | outfit, weight, gym: `shirt-w1-g1`. Carries the Body mark |
| `collar` | 6 | outfit. It is the Social mark |
| `skull` | 6 | weight, and stubble on stage 1: `w1`, `w0-stubble` |
| `hair` | 2 | `messy`, `short` |
| `shadows` | 2 | `light`, `heavy`. The Sleep mark |
| `eyes` | 15 | gaze and lid opening: `gaze2-open100` |
| `brows`, `mouth` | 4 each | `tired`, `neutral`, `content`, `confident` |
| `nose` | 1 | |
| `glasses` | 1 | The Learning mark |

That is 226 files for one direction. Most are the same drawing a little wider or narrower, which is why a generator draws them.

**What is not in a layer.** Posture is five transforms (upper body, shoulder girdle, each arm, head) chosen by the Social trait; the idle loop is CSS on the groups inside them; the head is placed 8 % larger about the chin. A layer is drawn once, upright and still, and inherits all three.

**Replacing a layer by a file, without code.** `node tools/build.mjs <work-dir> --layers <dir>` writes every generated layer as `<dir>/<A|B|C>/<layer>/<variant>.svg`: the same viewBox, the paints as variables, and a default palette on the root so that the file opens in colour in an editor. `node tools/build.mjs <work-dir> --use <dir>` does the reverse: any file found at `<dir>/<layer>/<variant>.svg` is used in place of the generated layer. A file may be less specific than the variant: `torso/shirt.svg` stands for every weight and gym of the shirt, `torso/shirt-w0.svg` for the heavier build only. I tested it with two files written by hand, `hair/short.svg` and `mouth/content.svg`: the mock page was rebuilt with them, including the small "next stage" picture, with no change to the tools. Those test files and the 226 exported ones were scratch and are not in the repository.

Rules for a hand-drawn file: SVG paths only, in place in the 360 × 540 frame; fills and strokes are the variables above and nothing else; no gradient, filter, mask, image or text; a clip path is allowed; the anchors of the layer are respected; an area mark keeps its area variable. A hand-drawn layer brings its own shading (shapes painted with the `-s` and `-h` variables), so the choice of direction no longer applies to it, while the colour progress still does.

All 2,916 combinations of stage, sleep, weight, activity, social, gym and learning were built once by a script to check that none fails. One picture takes about 0.35 ms to build in Node and weighs 38 to 54 KB as SVG text with its scene.

### Animation

CSS keyframes only, on `transform`, with no script and no library (`ANIM_CSS` in `tools/style.mjs`).

| Motion | What moves | Loop |
|---|---|---|
| Breathing | the upper body rises 1.5 units and stretches 0.6 % from the hips | one breath: 5.6 s, 4 s or 2.8 s by activity |
| Weight shift | the upper body slides 2.2 units to one side and 1.4 to the other; the legs lean with it from the ground, so the feet stay planted | three breaths |
| Head | turns by less than one degree each way | two breaths |
| Blink | the eyes close on their own line and open again in about 0.2 s | 5.3 s |
| Sigh, low activity only | a slow breath in, held, then the trunk drops 1.6 units below rest and the head nods 3° | every breath; the blink is slower and closed longer |
| Bounce, high activity only | the whole figure stretches 1.1 % from the ground | twice a breath |

The rules sit inside `@media (prefers-reduced-motion: no-preference)`. Without them the picture is one still frame, the rest pose. Measured in the preview: 15 animations for three figures in an average month, 18 in a great month, 0 with reduced motion emulated.

### How the character stays original

- He was built from points typed for this project in `tools/character.mjs`. No image was used as a model and no asset was loaded.
- He is a plain adult with no signature: short side-parted hair, round-cornered glasses, ordinary clothes without a logo, a stripe or a brand shape; the running shoes have a coloured sole and no side mark; there is no cap, moustache, cape, glove or prop.
- The six stages tell a common story of getting one's life in order through six ordinary rooms. I know of no single picture they would be taken for, unlike the evolution row of exploration 04.
- Family resemblances I can see and consider generic: flat "people" illustration as used by many products, and avatar builders with glasses and a side part. The 8 % larger head and the coloured collar, waist and wristband are what set him apart; they are modest.
- He does not reuse the gym figure of exploration 02, which is a jointed puppet in profile with a square head.
- This is my own judgement from the drawings. I did not run an image search against existing characters. A quick one by the project lead before the character ships would close the question.

---

## Direction A — Ink

**Idea.** The family of the gym figures, with ten times the drawing: an ink outline, light flat tones and one shade.

**Rendering.** Outline `#141414`, 1.9 units on the man; scenery in a 1.2 unit grey line `#b8b8b8`, so he is the only thing in ink. Fills are the palette lightened by a third towards white (by half for scenery). One shade per material, as a crescent on the lower right of each shape. Area marks get the ink outline too, except the shadows under the eyes and the laces.

**Layers and contract.** As above. The outline is added by the rendering, so a layer does not contain it.

**Reads well.**
- At 300 px: everything that is a contour. Posture, the uncombed hair, the hood and the pocket, the jacket lapels, the hands. It is the direction where the clothes look most drawn.
- At 120 px: the best face of the three. The outline holds the eyes, the glasses and the smile where colour alone fades.
- It sits most quietly in a page made of hairlines, and it is the nearest to what was liked in exploration 02.

**Reads badly.**
- Colour as progress is weakest here. The fills are pale by construction, so the step from level 13 to 24 is a tint, not an arrival.
- At 120 px the outline is 0.5 px and thickens small parts: fingers, laces and the far eye against the nose close up.
- The glasses are a gold line inside an ink line, the heaviest object on the face.
- Light shadows under the eyes are faint on pale skin at any size.

---

## Direction B — Flat editorial

**Idea.** No ink. Flat colour blocks, each with a thin edge of its own darker tone.

**Rendering.** Fill, plus a 1.2 unit edge in the shade tone of the same material (0.9 on scenery). No automatic shade and no rim; only the three cast shadows that are part of the drawing remain (chin on neck, near leg on far leg, the side of the nose). Chroma raised by 10 %.

**Layers and contract.** As above. It is the lightest: 105 paths for the man where A and C need about 140, and 28 KB against 43.

**Reads well.**
- Colour: the strongest and cleanest of the three. The level steps are the most visible here.
- At 120 px: the stage, the clothes and the area marks. Nothing turns to noise.
- It is the simplest to keep, to theme, and to hand to an illustrator.

**Reads badly.**
- Shapes of the same material merge. The arm against the torso is held by one thin edge, so weight and gym, which live exactly there, are the weakest of the three at 300 px and are not readable at 120 px.
- The face is the flattest: without the shade under the brow and on the cheek he looks more like an avatar than like a person.
- It is the most common look of the three; of the three it is the one most likely to be taken for stock illustration.

---

## Direction C — Soft cel

**Idea.** Flat fills with one darker tone and one light rim per material, and no outline: a little volume, still flat.

**Rendering.** Each shape gets two crescents cut from itself: the shade on the lower right (shifted 3.4 by 2.4 units), the rim on the upper left (2 by 1.6). Both are flat fills clipped to the shape; there is no gradient, blur or opacity. The drawn cast shadows are added (the near arm on the torso, the chin, the far leg). Scenery has no volume and a 0.8 unit edge of its own tone.

**Layers and contract.** As above. The crescents are made by the rendering from the shape itself, so a generated layer needs no shading; a hand-drawn layer would bring its own.

**Reads well.**
- At 300 px: the body. The shade separates arm from torso and one leg from the other without a line, so the three builds and the three gym states read best here, though still as a comparison (see below).
- The skin: with its shade and rim it is where "greyish" and "healthy" differ most, which is the first thing the levels change.
- The face keeps its volume: brow, cheek and jaw.
- The scene stays behind him without any rule about ink.

**Reads badly.**
- At 120 px the rim is half a pixel and the shade under one pixel: they stop describing volume and only soften the edges. At that size C is B, slightly blurred.
- Without an outline, light things on a light wall depend on the palette: the cream T-shirt on the pale wall of stage 3 is the closest call.
- The automatic crescent is the same on every shape. On long limbs it looks right; on the hands and the shoes it is a rule, not a drawing.

---

## What reads at 300 px and at 120 px, all directions

Judged on the sheets and on a strip rendered at true size.

| | 300 px | 120 px |
|---|---|---|
| Stage (scene, clothes, colour level) | at once | at once |
| Mood | clear: brows and mouth, the open smile | tired and confident yes; neutral against content no |
| Sleep | heavy: clear. Light: a thin violet line, clear in B and C | heavy only, as two violet dots |
| Social | closed against neutral: clear. Neutral against open: the eyes and a chin, a matter of comparison | closed only |
| Weight | heavier against middle: clear on the waist and the jaw. Middle against leaner: a comparison | heavier only, side by side |
| Gym | the weakest trait. Clearer with the short sleeves of stage 3 than under a jumper or a jacket | no |
| Activity | running shoes: clear. The rest is tempo and cannot be seen in a still | the green soles |
| Learning | clear | clear |
| Area marks | clear | collar, waist and soles yes; wristband and laces are one or two pixels |

So 120 px is enough for "who he is today in two words" (stage, tired or fine, glasses) and not for the six traits. The trait list beside him on the page stays necessary; it is in the mock for that reason.

## Recommendation

**Direction C.**

- The brief asks for a man whose face and body can be read. C is the one where the body reads best, and the body carries two of the six traits.
- Colour as progress needs colour that can be full. A is pale by construction; B and C both carry it, and C adds the difference between grey skin and healthy skin.
- It answers "looks generated and unfinished" better than B: one shade and one rim are what make flat shapes look finished.
- Its weakness is small sizes, and the Character page shows him large. Where a small one is needed, the same picture can be drawn in B: it is one parameter, not a second character.

When to choose otherwise:

- **A** if the character must belong to the same hand as the gym figures and stay as quiet as the rest of LifeOS, accepting that colour will say less.
- **B** if he is to appear small in several places (Today, the sidebar), or if an illustrator is going to redraw everything anyway: it is the cheapest base.

Five things to decide before a spec:

1. **The drawing itself.** It is consistent and readable; it is not yet charming. Named weaknesses: the hands are mittens with two finger lines; he stands straight on both feet with his arms hanging, a rig pose and not a drawn one; the shoes are simple; the collar over the jumper reads as a small bow; the open smile is close to a cartoon. These are what a hand should fix first.
2. **How loud the marks may be.** The whole collar is pink and the whole hem or belt is orange. It is the rule of exploration 04 at ten times the size. A thinner trim would be quieter and harder to see at 120 px.
3. **Weight and gym.** I kept them believable, so their steps are small. If they must be read without comparing, they have to be drawn further than I think is kind for weight.
4. **The six stages and their levels**, and whether the story (from a cluttered room to a house) is the one wanted.
5. **Skin tone and hair** as settings: five end tones are proposed; hair has one colour and two cuts, and no setting yet.

## Effort to build it in the app

For direction C with its scenes.

| Work | Scope | Rough effort |
|---|---|---|
| Generator in the web app | Port the six modules to TypeScript (about 900 lines without the sheets), a component that renders the SVG inline with the palette as CSS variables, the idle loop and reduced motion in the stylesheet, colours from the design tokens, tests (every combination builds, anchors, palette at each level), a page in the style guide. | 3 days |
| Drawing | Either a pass by hand on the generator (hands, shoes, a less stiff stance, the collars, a second look at each scene): 3 days. Or an illustrator: see below; then 1 day to load their files through the contract. | 1 to 3 days |
| Traits | The six rules of exploration 04 in the API domain, the weekly evaluation, the "no data" case, the mood, tests. | 2 days |
| XP and levels | An ADR, XP stored per day, level, stage, the colour windows, the dates and notes of level-ups. | 1.5 days |
| Character page | The layout of `in-context.png`, the trait list, next stage, level-ups, tests. | 2 days |
| Review with the project lead | One round on the drawing, one on the thresholds. | 1 day |

About 11 to 13 working days for the character. Badges and achievements are not re-estimated: exploration 04 put them at 7 to 8 days (pictograms, about 20 families of rules, their pages).

A dark theme is not drawn. Every paint is a variable, so it is a second palette, and the scenes are the part that would need a look.

## What an illustrator would need to deliver

To replace every generated layer of one direction:

- **About 40 base drawings**: 6 scenes; 6 tops; 4 arms with their hands (long sleeve with a ribbed cuff, shirt sleeve, jacket sleeve, short sleeve) for each side; 2 trouser cuts and the jeans details; 2 pairs of shoes (plain, running) and their two recolours; neck; head with ear; 2 haircuts; eyes; brows; nose; 4 mouths; shadows; glasses; 3 collars; the hood.
- **Their variants, about 120 files in all** thanks to the less specific file names: each top in 3 builds (18), each arm in 3 gym states for each outfit (36), trousers in 3 builds (9), the head in 3 builds and with stubble (6), the neck in 3, the eyes in 5 lid openings by 3 gazes (15), brows in 4, shadows in 2. If the tops must also change with gym, 54 instead of 18.
- **The format** of the contract above: one SVG per variant, drawn in place in the 360 × 540 frame, respecting the anchors, painted only with the material variables, shading included as flat shapes, the area marks painted with the area variables, no gradient, filter, mask, image or text.
- **As a starting point** they receive the 226 exported files of the chosen direction, to draw over, and `preview.html` to see every state move.
- **Not to deliver**: posture, animation, colours by level, the palette. Those stay in the code.

A cheaper order, and the one I would propose: the head (3), the hair (2), the face parts (about 27), the hands inside the arms, and the six scenes. That is where a hand shows most, and the generator keeps the body and the clothes.

## Limits of this exploration

- **Judged from stills.** I looked at the sheets, at a strip at true 120 px, and at the preview frozen at 0.7 s, 1.7 s and 3.6 s. I counted the running animations. I have not seen the loops play; `preview.html` is where to judge the motion, the sigh and the bounce in particular.
- **Browser.** Built and captured in headless Microsoft Edge 157 only, with its own temporary profile and extensions off. The idle loop relies on `transform-box: view-box`; not checked in Firefox or Safari.
- **One geometry.** The three directions are three renderings. A direction drawn by hand in its own manner would differ more than these do.
- **Pose.** One standing pose. Posture is five transforms on it; the open stance and the neutral one are close.
- **Activity** shows in a still only through the shoes.
- **Skin and hair.** One skin tone is drawn; the four others are swatches. The grey start suits the lighter tones better than the darker ones.
- **Scenes.** They are pale and, below level 10, grey on grey by design; the bed of stages 1 and 2 is the least readable object. The house of stage 6 is the only outdoor scene, and his shadow there is a guess.
- **Badges.** The mock page reuses the pixel badges of exploration 04, drawn by its tools: they are the only raster images on it, and the character itself contains none.
- **Mock page.** Levels, dates, kilometres, badge names and counts are invented to place the elements. The sidebar icons are redrawn approximations of the Solar set. The page has no primary black button, as in exploration 04.
- **Phone.** The preview was checked at 390 px for overflow only. The Character page was not drawn for a phone.
- **Font.** The pages embed the Onest files read from `node_modules/@fontsource/onest`; nothing was installed or changed.
