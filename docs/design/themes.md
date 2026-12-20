# Themes

A theme changes the whole look of LifeOS: colours, fonts, sizes, radii, shadows, motion, the palette of the drawings and, if wanted, the drawings themselves (ADR-0030). Two themes are shipped, "Default" and "Default Dark". This page says what a theme holds and how to add one.

## Adding a theme

1. Copy `apps/web/src/style/themes/default-dark.ts` to a new file in the same folder, for example `apps/web/src/style/themes/paper.ts`.
2. Give it its own `id` (lower-case words joined by hyphens, at most 40 characters) and its `label`, the name shown in Settings.
3. Change the values.
4. Optionally, put drawn files in `artwork/<id>/` (see "Artwork").

That is all. The file is found by its place in the folder: no list to edit, no component to touch. After a build the theme is offered in Settings, in the account menu of the top bar and in the theme selector of the style guide.

| Rule | Why |
|---|---|
| The file exports one constant named `theme`, of the type `Theme` | The registry reads that name; the type makes a missing token a compile error |
| The id is not `scenes`, `character`, `badges` or `chest` | Those are the shared artwork folders |
| The id `default` stays the theme of `default.ts` | It is the fallback when the stored theme is not installed |
| Helpers shared by themes live outside `themes/` | Every `.ts` file of `themes/` is taken for a theme |

`npm run test -w @lifeos/web` then checks the new theme with no test to write: it must define exactly the custom properties of the default theme, keep every text at 4.5 : 1 or more on the surfaces it is used on, keep every colour square, chart mark and icon at 3 : 1 or more, keep the Gym accent 45 or more (ΔE, CIE76) from the other accents and from the positive green, and every stylesheet must find its tokens in it. `apps/web/src/style/theme-contrast.ts` lists the pairs that are checked.

## What a theme holds

| Part | Content | Custom properties |
|---|---|---|
| `id`, `label`, `scheme` | The identifier stored by the API, the name shown, and `light` or `dark`, which sets `color-scheme` so that date fields, selects and scrollbars follow | `data-theme` on the page |
| `color` | Surfaces (the band of the Source key figures among them), hairlines, text, actions, focus, feedback, delta badges, headline tones, the neutral marker, the calendar set, the home set of the plans, the neutral card, the scrim, the eight areas (accent, edge, tint, tint line), the illustration greys and the pixel palette | `--color-*` |
| `hatch` and `surface` | The ground and the two lines of the hatching, and the pattern made of them | `--hatch-*`, `--surface-hatched` |
| `chart` | Lines, bars, stack segments, markers, gridlines, the corridor band, reference and projection lines, progress tracks and fills | `--chart-*` |
| `figure` | The outline, the fills, the headband and the three line widths of the gym figures | `--figure-*` |
| `shadow` | `raised` for sheets and `overlay` for menus, panels, tooltips and the chest dialog | `--shadow-*` |
| `scale` | Font families, text styles, the spacing unit, radii, border widths, sizes, gutters, chart and calendar metrics, breakpoints, proportions, opacities, motion durations, easings, sprite and chest timings | `--font-*`, `--text-*`, `--space-*`, `--radius-*`, `--border-*`, `--size-*`, `--gutter-*`, `--chart-*`, `--calendar-*`, `--motion-*`, `--ease-*`, `--opacity-*`, `--proportion-*` |
| `variants` | The component variants below | `data-card-surface`, `data-chart-curve` on the page; `figureRim` is read by the canvas |

Both shipped themes use `defaultScale` from `apps/web/src/style/tokens/scale.ts`. A theme that wants other sizes spreads it and replaces what it changes:

```ts
scale: {
  ...defaultScale,
  radiiPx: { ...defaultScale.radiiPx, lg: 2 },
},
```

The pixel palette (`color.pixel`) is what the scenes, the badges, the chest and the coin are painted with: `paper` is the fill, `ink` the outline, `mist`, `tone`, `ground`, `shade` and `dark` the greys from the fill to the outline, then one colour per area. On a dark theme the outline is light and the fill dark.

The character has a palette of its own, `color.pixelFigure`, with the same fourteen names (`--color-pixel-figure-*`). In "Default" it is the pixel palette. In "Default Dark" it is the palette of Default, so the character keeps a light body with a dark outline on the dark page, in front of scenes that stay dark.

The Studio style has tokens of its own for its Drinks and Sleep pages, `--studio-*`, one dark and one light set for the phone and for wider screens in `apps/web/src/style/studio/`. A theme does not define them: Studio takes the set of the theme's `scheme`, and the sidebar color of the theme for its source list on wider screens.

## Component variants

A theme may switch three things that tokens cannot express.

| Variant | Values | Effect |
|---|---|---|
| `cardSurface` | `tinted` (both shipped themes), `plain` | Entry cards and calendar events take the tint of their area, or sit on the raised surface with only their accent line or edge |
| `chartCurve` | `smooth` (both shipped themes), `straight` | Lines and the corridor band are drawn as curves through the points, or as straight segments |
| `figureRim` | `none` (Default), `rim` (Default Dark) | The generated character is drawn as it is, or with a rim of one cell in the fill colour of its palette around its silhouette, which keeps a dark outline and dark hair visible on a dark page |

Corners, hatching, shadows and the shape of the area marker are tokens (`radiiPx`, `hatch`, `shadow`), so they need no variant.

## Artwork

The contract of `docs/design/character-assets.md` holds for each theme. A drawn file is looked up in this order:

1. `artwork/<theme-id>/…`, PNG then SVG;
2. `artwork/…`, PNG then SVG;
3. the generator, painted with the pixel palette of the theme, and the character with `color.pixelFigure`.

```
artwork/
  character/stage-4.png              every theme
  default-dark/
    character/stage-4.png            Default Dark only
    badges/frames/running-gold.svg
```

A file of the theme wins whatever its format: `artwork/default-dark/chest/coin.svg` is used before `artwork/chest/coin.png`. The folders of the other themes are ignored. Gym figures are not artwork files: they are drawn from the `figure` tokens.

## How the theme reaches the page

| Step | Where |
|---|---|
| The choice is one value for the installation, stored by the API | `GET` and `PUT /api/settings`, table `app_settings` |
| A local copy (the id, the scheme and the page colour) is kept in the browser | `apps/web/src/style/first-paint.ts`, key `lifeos.first-paint` |
| Before the bundle loads, a script of the page sets the background from that copy | `apps/web/index.html` |
| Before the first render, the theme of the copy is applied whole; without a copy the page waits for the settings answer, 1.5 s at most, then starts on Default. The style is chosen the same way (ADR-0036, `docs/architecture.md`, "Styles") | `apps/web/src/app/first-appearance.ts`, `main.tsx` |
| The API answer then wins over the copy; a choice is applied at once, saved, and put back if the save fails | `apps/web/src/features/settings/ThemeChoiceProvider.tsx` |
| Components read the theme | CSS custom properties; `useTheme()` of `apps/web/src/ui/theme` for what TypeScript computes (chart geometry, calendar grid, breakpoints, timings, the canvas palette) |

There is no automatic switching by system preference or time of day.

## Looking at a theme

The style guide (`/style-guide`) shows one section per page, in any registered theme: its theme selector previews a theme inside the style guide only and never changes the theme of the application. "Compare" shows the section in two themes side by side. `?theme=` and `?compare=` keep both in the address, for example `/style-guide/charts-and-insights?theme=default&compare=default-dark`.

## What does not follow a theme

- `apps/web/public/favicon.svg`, a static file: it keeps the mark of Default.
- Drawn artwork files, which bring their own colours; a theme folder is the way to give a theme its own.
- Covers, posters and the profile photo, which are pictures.
- The very first load of a browser that has never opened LifeOS: it has no local copy, so it waits for the API before it draws anything.
