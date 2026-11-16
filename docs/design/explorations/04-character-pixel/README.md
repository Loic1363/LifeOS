# Design exploration 04 — Character and badges, pixel art

Three directions for the pixel-art character of the future "Milestones · Character" page, and for the achievement badges that go with it. Nothing in the application was changed.

| Direction | Seven stages | Traits on the desk stage | Badges |
|---|---|---|---|
| A — Mono | `direction-a.png` | `conditions-a.png` | `badges-a.png` |
| B — Accent | `direction-b.png` | `conditions-b.png` | `badges-b.png` |
| C — Scene | `direction-c.png` | `conditions-c.png` | `badges-c.png` |

- `walk-b.png`: the walk cycle of direction B at its three speeds, as frame strips, and four frames of the walk of every stage.
- `in-context.png`: direction B in a mock "Milestones · Character" page at 1920 × 1080, laid out with the Today direction A rules.
- `preview.html`: the three directions animated, idle and walk, with a switch between a bad, an average and a great month. One file, about 250 KB, nothing loaded from the network.
- `tools/`: the generator. `pixel.mjs` (grid, masks, PNG writer), `character.mjs` (the seven bodies and the trait layers), `scenes.mjs`, `badges.mjs`, `build.mjs` (sheets and preview), `shoot.mjs` (screenshots, taken from exploration 02). Plain Node.js, no dependency.

To regenerate: `node tools/build.mjs <work-dir>`, then `node tools/shoot.mjs <temporary-profile-dir> <work-dir>/jobs.json`. Both directories are scratch and can be deleted afterwards.

**Recommendation: direction B**, with glasses as the learning detail, and the scenes of C kept as an optional backdrop for later. Reasons, open questions and effort are at the end.

I kept the split proposed in the brief. One thing to know when comparing: C is not a third way of drawing the character. It is the B character on a backdrop, so `conditions-c.png` differs from `conditions-b.png` only by what is behind the figure. That is deliberate: it answers whether the traits survive a scene, which was the open question about C.

## What the three share

### The character

A figure in profile, facing right, with a large head: 13 × 13 pixels with its tuft, on a body of 28. The head is large because three of the six traits live in the face. It has one eye of 1 × 2 pixels, no nose and no mouth at rest, and a two-pixel tuft on the crown that every stage keeps, from the first primate to the last person. The tuft is what says "the same individual".

The seven stages:

| | Stage | Body | Height |
|---|---|---|---|
| 1 | On all fours | grey fur, tail, hands and feet bare | 25 px |
| 2 | Knuckle-walking | grey fur, long arms to the ground | 31 px |
| 3 | Upright with a stick | lighter fur, bent knees, a staff in the far hand | 37 px |
| 4 | Gathering fruit | lighter fur, straighter, reaching a fruit on a low branch | 40 px |
| 5 | First clothes and a tool | bare skin, a hide tunic with a ragged hem, a stone axe | 41 px |
| 6 | A shirt and a bag | white shirt, trousers, shoes, a satchel on a strap | 41 px |
| 7 | At a desk with a computer | jumper, trousers, shoes, one hand on the keyboard of a standing desk | 41 px |

Two choices of mine in that list:

- **The last stage stands.** The desk is a standing desk. A seated figure would need a second skeleton, and a slumped one would fix the posture, which belongs to the Social trait and must stay free on every stage.
- **The far hand does the work, the near arm hangs free.** Stick, fruit, axe and keyboard are all held by the arm behind the body. In my first version the near arm held them and crossed the belly, and neither the weight nor the gym trait could be read on the desk stage. With the near arm hanging, both read on every stage.

### Grid and scale: 48 × 48

I propose 48 × 48, not 32 × 32.

- The face needs six rows under the hairline: the eye (2), the shadows (2), one empty row, the mouth (1). The glasses add a frame around the eye. At 32 × 32 the head would be 8 or 9 pixels high with four or five rows of face, so heavy shadows, glasses and mouth could not each have their own pixels.
- Weight has three silhouettes. At 48 the belly moves by 1.5 and then 2 pixels and the waist band grows with it. At 32 each step would be one pixel or less.
- The cost is size on screen: the sprite is 96 px at 2×, 144 px at 3×, 288 px at 6× and 384 px at 8× (the mock page). It cannot be shown smaller than 96 px. A character this size is not for a sidebar or a list row; a 32 × 32 head-only crop could serve there later.

The feet rest on row 43 and the ground line is row 44. Scaling is by whole numbers only, with `image-rendering: pixelated`. Every sheet was captured at a device scale of 1, so each sprite pixel is exactly 2, 3, 4, 5, 6 or 8 screen pixels.

### How the layers combine

The sprite is not stored: it is drawn from a description, in passes, by `drawCharacter({ stage, dir, cond, anim, frame })`. Each pass reads one trait and they share one skeleton, so any combination is valid on any stage. Each direction sheet shows the passes apart ("One sprite, pass by pass").

| Pass | Reads | What it draws |
|---|---|---|
| Skeleton | stage, social | Joint positions. Hunched: the spine leans 8° to 14° further, the head drops 2 px and moves forward, a hump is added to the back, the eye sits one row lower. Upright: 3° to 8° straighter, head 1 px higher, chest forward, a two-pixel mouth. |
| Stage body | stage | Tail, legs, feet or shoes, head, clothes, what the far hand holds. |
| Silhouette | weight | The torso. The back is a fixed line; only the front profile moves. Heavier also thickens the thighs by 1 px. |
| Arms and belly | gym | Arm width 2, 3 or 4 px. Soft: the belly sits low, the chest narrows, a fold line. Defined: the mass moves up to the chest, two short lines on the belly, one on the upper arm. |
| Eyes | sleep | The eye; 2 pixels of shadow under it, or 5 pixels and a lowered lid. |
| Accessories | learning, all | The glasses, and the bands described below. |
| Motion | activity | Which walk strip is used, and the breath puff. |

Weight and gym both touch the belly, as the brief asks. They stay apart because weight changes how much there is and gym changes where it sits and how thick the arm is.

All 1,134 combinations of stage, weight, gym, posture, eyes and glasses were drawn once by a script to check that none fails; with the three walk speeds that is 3,402. One sprite takes about 0.3 ms to draw in Node, so the application does not need sprite files: the same code can draw the current state to a canvas, or produce a strip when the state changes. `build.mjs --sprites <dir>` writes the atlases as PNG for anyone who wants files (32 cells by 7, 1536 × 336 px, per direction and per month).

### One place per area

The brief gave three examples of an accent on a trait. I extended them into a rule: each area has one fixed place on the body, on every stage.

| Area | Place | Trait it marks |
|---|---|---|
| Sleep `#664af8` | under the eye | shadows; absent when rested |
| Body `#ef6818` | a band at the waist | silhouette; the band gets longer with the belly |
| Activity `#139c7e` | a band at the ankle | walk |
| Social `#f20575` | a band at the neck | posture |
| Gym `#6e9d0e` | a wristband | arms |
| Learning `#b98600` | the glasses | present or absent |

A side effect: the primates wear a wristband and an ankle band. I find it fits a tracker application, and it reads as tagged, not as dressed. It is a question for the project lead.

### The learning detail

`conditions-*.png` shows the three options of the brief side by side.

- **Glasses (recommended).** They work on all seven stages, including on all fours, they live on the head and so survive every arm pose and the walk, and a primate in glasses is the one joke the character makes. Their weakness: the frame takes the second row of the heavy shadows, so with glasses heavy shadows are 3 pixels and the lid instead of 5 pixels and the lid.
- **A book.** Held up in the far hand. Clear at 3× in B, where it is gold. It is not possible on stages 1 and 2, whose hands are on the ground, and it takes the hand that holds the stick, the axe or the keyboard.
- **A speech bubble with a word.** The most readable at small size and independent of everything else. It needs 15 × 10 pixels of free space in front of the head, where the tree and the screen are, and it turns the character into something that talks, which the rest of LifeOS does not do.

### Animation

- **Idle.** Eight frames of 400 ms, a 3.2 s loop made of three drawings: at rest, breathing in (the chest swells and the shoulders rise by 1 px; on stages 1 and 2 the trunk swells), and one blink.
- **Walk.** Eight frames a cycle, at three speeds that differ by stride as well as tempo (`walk-b.png`):

| | Frame | Cycle | Forward per cycle at 1× | Also |
|---|---|---|---|---|
| Slow, out of shape | 170 ms | 1.36 s | 8 px | a breath puff on frames 2 to 4 |
| Normal | 110 ms | 0.88 s | 16 px | the body rises and falls by 1 px |
| Brisk | 75 ms | 0.60 s | 24 px | leans 5° forward, wider arm swing |

- **Technique.** A sprite strip as a background image and `animation: … steps(8)` on `background-position-x`. No script moves anything and there is no library. In `preview.html` the walker also crosses a lane at the speed that matches its stride.
- **Reduced motion.** The animation rules sit inside `@media (prefers-reduced-motion: no-preference)`. Without them a sprite shows one frame: the rest frame for the idle loop, the third frame for a walk. Measured in the preview: 60 animations running, 0 with reduced motion emulated.

### How the character stays original

- It was built from geometry and from pixel maps typed for this project (the five heads are rows of characters in `tools/character.mjs`). No image was used as a model.
- It has no feature that belongs to a known character: no cap, hat, gloves, moustache, overalls, cape, weapon or logo; the eye is one dark column; the hair is a plain dark cap with a tuft; the clothes are a shirt, a jumper, trousers and shoes without detail.
- The stages share the idea of human evolution with a very famous illustration and avoid its picture: the figures do not march in single file with the same stride, each stands at its own activity with its own prop, the last one stands at a desk instead of slumping at a screen as the well-known parody does, and the application never shows the seven in a row. The page shows one stage and the grey outline of the next. The row exists only on the direction sheets, because the brief asks for the comparison.
- Family resemblances I can see and consider generic: stage 1 could be taken for a cat or a lemur; stage 5 uses the stock props of a "cave man", a hide and a stone axe, which are the idea itself; a big-headed profile figure is common in pixel art as a whole.
- This is my own judgement from the drawings. I did not run an image search against existing characters. A quick one by the project lead before the character ships would close the question.
- The gym figure of exploration 02 was not reused: that one is a vector puppet with a square head and a headband; this one shares nothing with it but the greys.

---

## Direction A — Mono

**Idea.** Ink and two greys. Colour appears as one pixel per trait, at the place of its area.

**Grid and scale.** 48 × 48, shown at 4× on the sheet.

**Palette.** Ink `#141414`, grey `#b8b8b8`, light grey `#dcdcdc`, on white. Six single pixels in the area colours. In an average month on stage 7, 6 of the 426 drawn pixels are coloured.

**Layers.** As described above. The differences from B: the bands are not drawn, only one pixel of each; the shadows under the eye are grey with one violet pixel; the glasses are an ink frame with one gold pixel; shoes and the far limbs use ink and grey, since there is no third grey.

**Reads well.** The stage, the posture and the silhouette, which are shapes. It is the closest to the gym figures and to the rest of LifeOS, and it would need nothing to work in a dark theme beyond swapping three greys.

**Reads badly.** Everything that B carries with colour. At 2× a single coloured pixel is 2 × 2 screen pixels and is not seen unless looked for. The grey shadows under the eye disappear into the face at 2× and 3×. The ink glasses merge with the eye and the hair and read as a dark square. In practice A shows four traits, not six.

---

## Direction B — Accent

**Idea.** The same drawing, with the area colour on the detail that shows each trait.

**Grid and scale.** 48 × 48, shown at 4× on the sheet, 8× in the mock page.

**Palette.** Ink `#141414`, `#3a3a3a` for the far limbs, the shoes and the bag, `#b8b8b8`, `#dcdcdc`, white, and the six area colours. All are existing tokens. In an average month on stage 7, 38 of the 426 drawn pixels are coloured, about 9 %.

**Layers.** As described above, with the bands drawn in full: 2 or 3 pixels at the wrist and the ankle, 5 to 8 at the neck and the waist.

**Reads well.**
- Sleep: two violet pixels are enough at 2×, where the grey ones of A are not.
- Learning: the gold frame separates the glasses from the eye and the hair.
- Weight: the orange band doubles the silhouette. It is longer on a heavier figure, so the trait can be read from the band alone.
- The colours are the area squares of the sidebar and of the trait list, so the page explains the character without a legend (`in-context.png`).

**Reads badly.**
- Gym, soft against middle, is the weakest step of all: about 30 pixels change, most of them inside the outline. Middle against defined is clear (the arm goes from 3 to 4 px and the chest comes forward).
- Weight, middle against leaner, is 1.5 pixels of belly: visible at 3×, a matter of comparison at 2×.
- Light shadows are two pixels. They read because they are violet, not because of their shape.
- Six colours on a 19-pixel-wide figure is the upper limit. It holds because each is a few pixels and they never touch; a seventh trait would not fit.
- In the walk, the waist band changes shape from frame to frame, because it follows a body that leans. It flickers slightly at the brisk speed.

How many pixels change from one state to the next, on stage 7 in B (A is within a few pixels of this):

| Trait | Worst to middle | Middle to best |
|---|---|---|
| Sleep | 5 | 2 |
| Weight | 54 | 49 |
| Social | 288 | 105 |
| Gym | 31 | 57 |
| Learning | 20 | |

---

## Direction C — Scene

**Idea.** The B character inside a scene of 64 × 48 pixels that changes with the stage: forest floor, savanna, cave mouth, fruit grove, field and hut, workshop, office.

**Grid and scale.** The 48 × 48 sprite is unchanged and sits in the scene with 8 pixels free on each side. Shown at 3× on the sheet, so that seven scenes fit side by side: a scene is a third wider than a sprite at the same scale.

**Palette.** That of B for the character. The scenery uses only `#b8b8b8` for lines, `#dcdcdc` and `#eeeeee` for fills and `#d0d0d0` for the ground, with no ink, so the character is always the darkest thing in the picture.

**Layers.** Scene, then the prop of the stage, then the character. In `preview.html` they are three separate images stacked by CSS, which is how the application would do it.

**Reads well.**
- The stage is understood at once, and a level-up changes the whole picture, not only the figure. It is the most rewarding of the three.
- The traits survive. Because the scenery has no ink and no colour, nothing on `conditions-c.png` reads worse than on `conditions-b.png`.

**Reads badly.**
- At 2× the scenery is 2-pixel grey lines on white: the window, the hut and the acacia hold, the tools on the workshop wall and the fire do not.
- It is a picture, where the rest of LifeOS has no decorative illustration. On the Character page that can be the point; anywhere else it would be too much.
- The character walks on the spot in front of a still scene. Moving the scene is possible, and is more work than everything else in the animation.
- Seven more drawings to make and keep, and a wider block to place on the page.

---

## Badges

One language for the three directions (`badges-*.png`). A badge is a 32 × 32 cell, shown at 4× in the grid and 2× in lists.

**One shape per category.** Running: circle. Sleep: arch. Weight: trapezoid, the shape of a scale weight. Gym: octagon. Learning: bookmark. Social: diamond. Drinks: bottle cap. Logging: rounded square, the LifeOS area marker. In the middle, a pictogram of about 11 × 8 pixels.

**Five tiers, without colour.** Each tier adds one thing to the frame and keeps the rest:

| Tier | Adds |
|---|---|
| Bronze | a plain outline |
| Silver | an inner line |
| Gold | a grey rim between the two lines, and a ribbon end below |
| Platinum | a laurel sprig on each side |
| Diamond | a solid rim and a gem on top |

There is no metal colour. Bronze, silver and gold as colours are not LifeOS tokens, and five of them beside eight area colours would be the loudest thing on the page.

**Locked.** The frame of the tier in grey with nothing filled, so the target is visible. The sheets show the gold frame.

**By direction.** A: ink and greys, one pixel of the pictogram in the area colour. B: the whole pictogram in the area colour. C: the same on the pale tint of the area.

**Reads well.** The tier at 4× and at 2×, since each step changes the outer shape. The category by shape alone at 2×.

**Reads badly.**
- Platinum and diamond differ only by the rim and a 5-pixel gem; at 2× they are close. A larger ornament on top would fix it and needs two more rows of the cell.
- The laurel is 4 pixels wide and reads as texture more than as leaves at 2×.
- The pictograms are first drafts. The shoe, the moon, the dumbbell, the arrow and the tick read; the two people of Social and the open book do not yet.
- In A the category is carried by the shape alone, which is enough for eight categories and no more.

I recommend B for the badges as well: the area colour on the pictogram ties a badge to its area at a glance, and the frame stays neutral. C's tint adds little at 2× and would need a dark value for each area later.

---

## From data to traits (proposal)

Each trait is recomputed once a week, on Monday, from a rolling window. It moves by one step at a time, so two weeks of change are needed to go from worst to best or back. Thresholds follow the goals the user already edits, so changing a goal moves the thresholds with it.

| Trait | Data | Window | Worst | Middle | Best |
|---|---|---|---|---|---|
| Sleep | average sleep duration (Garmin) | 14 nights | under 6 h: heavy shadows | 6 h to 6 h 59: light shadows | 7 h or more: none |
| Weight | share of the weight plan covered, on the 7-day mean weight | the plan | under one third: heavier | one third to two thirds: middle | two thirds or more: leaner |
| Activity | running distance per week against the weekly goal (20 km) | 4 weeks | under 25 % (5 km): slow, breath puff | 25 to 74 %: normal | 75 % or more (15 km): brisk |
| Social | outings per week against the weekly target (2) | 4 weeks | under 0.5: hunched | 0.5 to 1.4: neutral | 1.5 or more: upright and open |
| Gym | workouts per week against the weekly goal (3) | 4 weeks | under 1: soft | 1 to 2.4: middle | 2.5 or more: defined |
| Learning | days with an English episode, 10 pages read or new vocabulary, per week | 2 weeks | under 2: no glasses | | 2 or more: glasses |

- With the plan of today, 111.5 to 80 kg, the weight thresholds are 101.0 and 90.5 kg. If the plan is redefined after reaching its target, the silhouette should stay lean; that rule needs writing.
- Sleep has the shortest window because eyes should answer fast; weight has none because the plan is the window.
- Without Garmin data for a whole window, Sleep and Activity keep their last state and the page says "no data", instead of sliding to the worst.
- A day with many steps and no run could keep Activity at "normal" (for example 8,000 steps a day on average). I left it out to keep one rule per trait.
- The page states each trait in plain words with the figure behind it and the next threshold, as in `in-context.png`: "Sleep · light shadows, 6 h 40 average · gone from 7 h".

## Experience and levels (proposal)

**Curve.** Going from level L to level L + 1 costs 250 × L XP. Reaching level L takes 125 × L × (L − 1) XP in total. Level 12 costs 3,000 XP, which is the "2,340 / 3,000 XP" of the mock.

**Stages.** Short at first, so the character changes early, then longer:

| Stage | From level | Total XP | At about 95 XP a day |
|---|---|---|---|
| 1 On all fours | 1 | 0 | day 1 |
| 2 Knuckle-walking | 4 | 1,500 | 2 weeks |
| 3 Upright with a stick | 8 | 7,000 | 2.5 months |
| 4 Gathering fruit | 12 | 16,500 | 6 months |
| 5 First clothes and a tool | 16 | 30,000 | 10 months |
| 6 A shirt and a bag | 20 | 47,500 | 1 year 4 months |
| 7 At a desk with a computer | 25 | 75,000 | 2 years 2 months |

Levels continue after 25; the stage stays.

**Where XP comes from.**
- Each day: the evolution score of that day divided by 10, so 0 to 100 XP. The score already measures habits over thirty days with rules the user can read (ADR-0016), so XP needs no second set of rules. At a score of 841 that is 84 XP a day.
- Each badge tier, once: 50, 100, 200, 400 and 800 XP from bronze to diamond.
- XP is never removed, so a level and a stage are never lost. A bad month shows on the traits and slows the bar; it does not move it back.

The "95 XP a day" of the table is 84 from the score and a share for badges. It is an estimate, not a measurement: the real pace depends on the score, which nobody has for a full year yet.

One consequence to accept or change: since the score is recomputed when a rule changes (ADR-0016), XP earned from it would have to be either recomputed too, or stored day by day when it is earned. Stored is the only choice compatible with "never lost".

---

## Recommendation

**Direction B, with glasses for Learning.**

- It is the only direction where all six traits can be read at 2×. A loses Sleep and Learning at that size, and those are two of the traits that change most often.
- Its colour is not decoration: every coloured pixel is the marker of an area, at a fixed place, and the trait list beside the character uses the same squares. That is the rule of `visual-reference.md`, applied to a drawing.
- It costs nothing more than A to produce: the same passes, a different colour table.
- C is B plus a backdrop. Choosing B now does not close C: the scenes can be added behind the same sprites later, on the Character page only, once the character itself is approved.

When to choose otherwise:

- **A** if the character must be as quiet as the gym figures and the traits are to be read in the list, not on the figure.
- **C from the start** if the Character page is meant to be a place to look at, with level-ups as its events. I would still approve the character alone first.

Four things to decide before a spec:

1. **The drawing itself.** These sprites are generated from rules and I judged them from still frames and strips; I have not seen the loops play. `preview.html` is where to judge the motion. The figure is consistent and readable; it is not yet charming everywhere. The hands are plus-shaped blobs, the near arm's outline is heavy on the torso, and the stage 5 hair is a block. A pass by hand on the five heads and the hands would do more than more code.
2. **Bands on the primates.** Accept the wristband and ankle band on stages 1 to 4, or show the bands only from stage 5 and keep the eyes and glasses as the only colour before that.
3. **XP from the score**, and stored when earned.
4. **How often a trait may change.** I propose weekly, one step at a time.

## Effort

For direction B, without scenes.

| Work | Scope | Rough effort |
|---|---|---|
| Character drawing | A pass by hand on heads, hands and props of the seven stages; arms in the walk; the gait on all fours. The generator stays; its maps and numbers change. | 2 to 3 days |
| Generator in the web app | Port `pixel.mjs` and `character.mjs` to TypeScript (about 900 lines, no dependency), tests on the grids, a component that draws to a canvas at a whole-number scale, reduced motion, tokens for the colours. | 2 days |
| Traits | Six rules in the API domain, the weekly evaluation, the "no data" case, tests. | 2 days |
| XP and levels | An ADR, XP stored per day, badge XP, level and stage, the dates of level-ups. | 1.5 days |
| Badges, drawing | The eight shapes and the five tiers exist and are generated, so 100 achievements × 5 tiers cost no drawing per badge. What is left is one pictogram per family of achievements: about 25 to 30, at 10 to 15 minutes each, and a second look at the gem and the laurel. | 1.5 days |
| Achievements, rules | About 100 achievements are about 20 families with five thresholds each (distance run, longest run, weeks at the running goal, kilograms lost, nights of 7 h, alcohol-free stretch, days logged in a row, and so on). Each family is a rule, its thresholds, its unlock date and its tests. | 4 to 5 days |
| Pages | Character page, achievements page, the congratulation card, the style guide, tests. | 3 days |
| Review with the project lead | One round on the drawing, one on the thresholds. | 1 day |

About 17 to 19 working days. The achievement rules are the largest part and are domain work, not drawing. The least certain part is the first line: how far the drawing has to go before it is liked.

Adding the scenes of C later: the seven exist as drafts; a pass on each and the stacking in the component is about 1.5 days, without a moving backdrop.

## Limits of this exploration

- **Browser.** Sheets and preview were built and captured in headless Microsoft Edge 157 only, with its own temporary profile and extensions off. The animation was checked by counting running animations (60, and 0 with reduced motion) and by reading the frame strips, not by watching it. Not checked in Firefox or Safari.
- **Feet.** The lane speed in the preview is computed from the stride. I did not verify frame by frame that the standing foot does not slide.
- **Fixed arm.** On stages 3 and 5 the far arm keeps its pose while walking, because it carries the stick or the axe.
- **Sheets.** The seven stages are at 4× in A and B and at 3× in C, the same scale within a sheet. On the conditions sheets Sleep is shown as a 6× crop of the head, Activity as one frame of each walk without the desk, and Learning standing without the desk so that the book and the bubble have room.
- **Dark theme.** Not drawn. Every colour is a named entry in `tools/pixel.mjs`, and the outline would have to become the light colour.
- **Speech bubble.** It uses a 3 × 5 pixel alphabet that exists only in the tools, and the word "yes" is a placeholder.
- **Mock page.** Levels, dates, kilometres, badge names and counts in `in-context.png` are invented to place the elements. The icons of the sidebar are redrawn approximations of the Solar set. The page has no primary black button, because I found no action that deserves one there.
- **Font.** The pages embed the Onest files read from `node_modules/@fontsource/onest`; nothing was installed or changed.
