import { drawFigure } from "./drawing.ts";
import { FIGURES } from "./exercises.ts";
import { figureStylesheet } from "./stylesheet.ts";

export interface GeneratedFile {
  readonly path: string;
  readonly content: string;
}

export const FIGURE_FOLDER = "src/ui/GymFigure/figures";
export const STYLESHEET_PATH = "src/style/figures/gym-figures.css";

export function generatedFiles(): readonly GeneratedFile[] {
  return [
    ...FIGURES.map((figure) => ({
      path: `${FIGURE_FOLDER}/${figure.name}.svg`,
      content: drawFigure(figure),
    })),
    { path: STYLESHEET_PATH, content: figureStylesheet() },
  ];
}
