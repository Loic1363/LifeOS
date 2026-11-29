# Character and badge artwork

The pixel character, its scenes, the badges, the chest and the coin of the Milestones pages are drawn by a generator (`apps/web/src/ui/pixel`). It is a provisional drawing. Any stage, trait layer, scene, badge frame or pictogram, and the chest and the coin, can be replaced by a drawn file placed in one folder, without a code change and without a rebuild: when a file exists it is used, otherwise the generator draws.

## The folder

| Item | Value |
|---|---|
| Folder | `artwork/` at the repository root, or the folder named by `ARTWORK_PATH` in `.env`: a path relative to the repository root, or an absolute path |
| Formats | PNG with transparency, or SVG |
| File names | Lower-case letters, digits and hyphens, then `.png` or `.svg`. Only the five folders below are read; any other file is ignored. |
| Listing | `GET /api/artwork` answers `{ files: [{ path, url }] }`, one entry per file, `path` relative to the folder with forward slashes |
| A file | `GET /api/artwork/files/<path>` |
| When a new file is seen | At the next load of the page. Nothing is built again and the API is not restarted. A file that was replaced gets a new address, so the browser does not show the old one. |

A missing or empty folder is not an error: everything is then generated. A file that cannot be read as a picture is ignored and the generator draws that part.

## One folder per theme

A theme may have its own drawings (ADR-0030). A folder named after the id of a theme, directly under the artwork folder, holds the same five folders and follows the same contract. A file is looked up in the folder of the active theme first, then in the shared folders, then the generator draws.

```
artwork/
  character/
    stage-4.png                    every theme
  default-dark/
    character/
      stage-4.png                  Default Dark only
    chest/
      coin.svg
```

| Item | Value |
|---|---|
| Folder name | The id of the theme: lower-case letters, digits and hyphens, at most 40 characters, for example `default` or `default-dark`. `scenes`, `character`, `badges` and `chest` are the shared folders and cannot be theme ids. |
| Listing | The same route. The `path` of a theme file carries its folder: `default-dark/character/stage-4.png`. Shared files come first, then the theme folders in name order. |
| Order | The theme's PNG, the theme's SVG, the shared PNG, the shared SVG, the generator. A file of the theme wins whatever its format. |
| Other themes | The folders of the themes that are not active are ignored. |

```
artwork/
  scenes/
    stage-4.png
  character/
    stage-4.png
    stage-4-sleep-heavy.png
  badges/
    frames/
      running-gold.png
      running-gold-locked.png
    pictograms/
      longest-run.png
  chest/
    chest.png
    coin.png
```

When a PNG and an SVG have the same name, the PNG is used.

## Grids

Every file is drawn on a pixel grid and shown at whole-number scales (2×, 3×, 5×, 8×) without smoothing.

| Part | Grid | Notes |
|---|---|---|
| Scene | 64 × 48 | The character cell sits 8 pixels in from the left. The ground line is row 44 (rows are counted from 0 at the top); rows 45 to 47 are the floor. |
| Character stage | 48 × 48 per cell | The character faces right. Its feet rest on row 43; row 44 is left empty for the ground line. |
| Trait layer | 48 × 48 per cell | Transparent except for what the layer adds. |
| Badge frame | 32 × 32 | The body of the badge with everything around it: ribbon, laurels, gem. |
| Pictogram | 32 × 32 | Transparent except for the pictogram, placed where it must appear on the badge. The generated ones are about 11 × 8 pixels around the centre. |
| Chest | 32 × 32 per cell | The chest stands on row 28; row 29 is its ground line. |
| Coin | 16 × 16 | A round coin, 12 pixels across, centred. |

- A PNG has exactly the size of its grid, or a whole multiple of it (96 × 96 for a character cell drawn at 2×).
- An SVG uses the grid as its view box (`viewBox="0 0 48 48"`) and states the same numbers as `width` and `height`, so that its proportions are known. A sheet of 8 cells is `viewBox="0 0 384 48"`.

## Names

`N` is the stage, 1 to 7.

| File | Replaces |
|---|---|
| `scenes/stage-N.png` | The scene behind stage N |
| `character/stage-N.png` | The body of stage N with what it holds or stands at (stick, tree, axe, bag, desk) |
| `character/stage-N-<trait>-<state>.png` | What one trait shows in one state, drawn over the stage |
| `badges/frames/<category>-<tier>.png` | The frame of a category at a tier |
| `badges/frames/<category>-<tier>-locked.png` | The same frame when the badge is locked (optional) |
| `badges/pictograms/<family>.png` | The pictogram of an achievement family |
| `badges/pictograms/<family>-locked.png` | The same pictogram on a locked badge (optional) |
| `chest/chest.png` | The chest that reveals coins |
| `chest/coin.png` | The coin shown beside a balance and a gain |

| Name part | Values |
|---|---|
| `<trait>-<state>` | `sleep-heavy`, `sleep-light`, `sleep-rested`, `weight-heavier`, `weight-middle`, `weight-lean`, `social-hunched`, `social-neutral`, `social-upright`, `gym-soft`, `gym-middle`, `gym-defined`, `learning-glasses` |
| `<category>` | `running`, `sleep`, `weight`, `gym`, `learning`, `social`, `drinks`, `logging`, `plans` |
| `<tier>` | `bronze`, `silver`, `gold`, `platinum`, `diamond` |
| `<family>` | The family of the achievement in `config/achievements.json`, for example `longest-run` |

Activity has no layer: it is the speed of the walk, which a drawn stage carries in its sheet (below). Learning has one layer, the glasses; without glasses nothing is drawn.

## Sheets: one cell, the idle loop, or the idle loop and the walks

A character stage and a trait layer are one cell or a horizontal sheet of cells of 48 × 48. The number of cells is read from the proportions of the picture.

| Cells | Size | Content | Behaviour |
|---|---|---|---|
| 1 | 48 × 48 | The rest pose | A still picture. It does not walk. |
| 8 | 384 × 48 | The idle loop: rest, rest, breath, breath, rest, blink, breath, breath | Idles, 400 ms a cell. It keeps idling where the generated character would walk. |
| 32 | 1536 × 48 | The idle loop, then 8 cells of the slow walk, 8 of the normal walk, 8 of the brisk walk | Idles, and walks at the speed of the activity trait: 170, 110 and 75 ms a cell. |

Each file follows its own sheet: a stage of 32 cells with a trait layer of one cell walks under a still layer. With reduced motion asked by the system, the first cell is shown.

## How the layers combine

Drawn from the back to the front:

1. The scene: the file, or the generated scene. Where the character is shown without its scene, only the ground line.
2. The stage: the file, or the generated body with its prop.
3. Over a drawn stage only: what the generator still adds (next section).
4. The trait layers that exist for the current states, in this order: weight, gym, social, sleep, learning.

A trait layer replaces what the generator draws for that trait in that state: under it, the generator draws the trait at rest (rested eyes, middle silhouette, neutral posture, middle arms, no glasses). A layer for one state does not affect the other states, which stay generated.

The grey outline of the next stage is the stage file, or the generated stage, filled in one grey, without scene, traits or motion.

## Over a drawn stage: what the generator still adds

A drawn stage replaces the body, so the generator can no longer change its silhouette, its arms or its posture. It still adds, at fixed anchors:

- the four bands: waist (Body), ankle (Activity), wrist (Gym), neck (Social);
- the eye shadows of Sleep, with the lowered lid when they are heavy; nothing for rested eyes;
- the glasses of Learning.

They are placed where the generated character has them in its neutral posture, middle silhouette and middle arms, on the same cell of the loop as the stage shows. A stage drawn to these anchors therefore receives them at the right place. Coordinates are `column,row` from the top left of the 48 × 48 cell, at rest (first cell):

| Stage | Eye (2 pixels high, from) | Glasses frame | Neck band | Waist band | Wrist band | Ankle band |
|---|---|---|---|---|---|---|
| 1 On all fours | 32,26 | 26,25 to 34,29 | 23,27 to 25,30 | 15,28 to 16,34 | 21,38 to 22,39 | 13,38 to 14,39 |
| 2 Knuckle-walking | 29,18 | 23,17 to 31,21 | 21,21 to 24,24 | 13,26 to 16,30 | 22,38 to 23,39 | 15,38 to 16,39 |
| 3 Upright with a stick | 23,12 | 17,11 to 25,15 | 16,17 to 22,19 | 13,24 to 16,26 | 19,31 to 21,32 | 15,38 to 17,39 |
| 4 Gathering fruit | 20,9 | 14,8 to 22,12 | 15,16 to 20,16 | 12,24 to 21,26 | 18,29 to 19,30 | 14,38 to 16,39 |
| 5 First clothes and a tool | 21,8 | 15,7 to 23,11 | 16,15 to 21,16 | 14,24 to 23,25 | 19,27 to 20,28 | 16,38 to 18,39 |
| 6 A shirt and a bag | 21,8 | 15,7 to 23,11 | 16,16 to 21,16 | 21,24 to 22,25 | 18,27 to 20,28 | 16,39 to 17,39 |
| 7 At a desk with a computer | 17,8 | 11,7 to 19,11 | 12,16 to 17,16 | 10,24 to 19,24 | 15,27 to 16,28 | 13,39 to 14,39 |

The eye shadows sit in the two rows under the eye; the temple of the glasses runs four pixels to the left of the frame on the row of the eye.

Limits of the contract:

- Over a drawn stage, the weight, gym and social traits show only through drawn layers (`stage-N-weight-heavier.png` and so on). Without them the figure keeps the drawn body in every state; the bands stay.
- The bands and the glasses follow the motion of the generated skeleton. A drawn walk that moves differently will show them slightly off during the walk; a trait layer sheet drawn with the walk avoids it for the glasses and the shadows.
- A drawn stage includes its prop. The generated tree of stage 4 and desk of stage 7 are not added to it.
- A drawn scene is still: the character idles and walks on the spot in front of it.

## Badges

A badge is two parts, each replaceable alone: the frame of its category and tier, and the pictogram of its family. A drawn frame can carry a generated pictogram and the reverse.

| Category | Generated shape | Colour of the pictogram |
|---|---|---|
| running | circle | Activity |
| sleep | arch | Sleep |
| weight | trapezoid | Body |
| gym | octagon | Gym |
| learning | bookmark | Learning |
| social | diamond | Social |
| drinks | bottle cap | Drinks |
| logging | rounded square | ink |
| plans | shield | ink |

The generated tiers add one thing each: bronze a plain outline, silver an inner line, gold a grey rim and a ribbon end, platinum a laurel sprig on each side, diamond a solid rim and a gem on top. A family without a pictogram, drawn or generated, shows a plain disc.

**Locked badges.** A locked badge shows the frame of its tier in grey. For a drawn part:

- if a `-locked` file exists, it is shown as it is;
- otherwise the part is faded to grey automatically: each pixel becomes a grey chosen by its lightness, from the shade grey of the palette for black to its fill colour for white, and transparency is kept.

## The chest and the coin

The chest is one cell or a horizontal sheet of five cells of 32 × 32: closed, three opening cells, open. The number of cells is read from the proportions of the picture.

| Cells | Size | Behaviour |
|---|---|---|
| 1 | 32 × 32 | A still picture, shown for every frame. Draw it open: the card with the coins appears under it. |
| 5 | 160 × 32 | Closed for 250 ms, then one cell every 110 ms until it is open. |

The generated chest and coin use ink and the illustration greys only, as the badge frames do. With reduced motion asked by the system, the open chest is shown at once. The coin is a single cell.

## Colours

The generator only uses the pixel palette of the active theme: `--color-pixel-paper` (the fill), `--color-pixel-ink` (the outline), the greys `--color-pixel-mist`, `-tone`, `-ground`, `-shade` and `-dark`, and one colour per area (`--color-pixel-body`, `-sleep`, `-activity`, `-social`, `-learning`, `-gym`, `-drinks`). In "Default" they are the illustration greys, white and the area accents, as before; in "Default Dark" the outline is light and the fill dark. The generated character alone is painted with a second palette of the same names, `--color-pixel-figure-*`: equal to the first in "Default", and the light palette of Default in "Default Dark", where a rim of one cell in its fill colour is drawn around it (the `figureRim` variant of the theme). What the generator draws over a stage file (bands, glasses, eye shadows) uses that second palette too, without a rim. A drawn file brings its own colours: draw one per theme, in its folder, when a file must follow the theme. To stay in the system, use the values of the theme; the style guide lists them under "Colours", in any theme.

## A worked example

To replace stage 4 and the gold running frame:

1. Draw the stage on a 48 × 48 grid, facing right, feet on row 43, with the eye at column 20, rows 9 and 10. Export it as `stage-4.png`, 48 × 48 pixels, transparent background. For an animated stage, export the 8 cells of the idle loop side by side, 384 × 48.
2. Put it in `artwork/character/`.
3. Draw the frame on a 32 × 32 grid, export it as `running-gold.png` and put it in `artwork/badges/frames/`.
4. Reload the Character page. Stage 4 shows the drawn body with the generated bands, shadows and glasses over it; every gold running badge shows the drawn frame around its generated pictogram, and a locked one shows it faded to grey.
5. Remove a file to return to the generated drawing.

The style guide ("Pixel character", "Pixel badges" and "Pixel chest") shows every stage, trait state, scene, shape, tier, pictogram and chest frame, and the coin, as the generator draws them.

## Where the code is

| Part | Place |
|---|---|
| Generator: grid, character, scenes, badges, pictograms | `apps/web/src/ui/pixel` |
| Names and sheets (`artwork.ts`), the lookup per theme (`themed-artwork.ts`), the order of layers (`plan.ts`), the canvas (`canvas.ts`) | `apps/web/src/ui/pixel` |
| Components | `ui/PixelCharacter`, `ui/PixelBadge`, `ui/PixelChest`, `ui/PixelCoin` |
| The chest and the coin | `apps/web/src/ui/pixel/chest.ts`; the timings are `chestMilliseconds` in the scale of the theme (`apps/web/src/style/tokens/scale.ts`) |
| The folder and its two routes | `apps/api/src/infrastructure/milestones/folder-artwork-store.ts`, `apps/api/src/interface/milestones/artwork.controller.ts`; the web reads the listing with `useArtworkFiles` |
| Fidelity to design exploration 04 | `apps/web/scripts/pixel-reference`: `reference-digests.json` holds one digest per drawing of the exploration scripts (every stage and trait combination at rest, every idle and walk cell, props, scenes, badge frames). A test fails when the exploration scripts no longer produce them or when the generator draws anything differently. `npm run pixel-reference -w @lifeos/web` writes the file again. |
