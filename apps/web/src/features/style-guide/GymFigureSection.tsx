import type { ReactElement } from "react";
import { GymFigure, figureHost, type GymFigureName } from "../../ui";
import { GuideGroup, GuideSection, TokenCaption } from "./guide-layout";
import { useGuideTokens } from "./guide-tokens";
import styles from "./style-guide.module.css";

interface FigureSample {
  readonly figure: GymFigureName;
  readonly name: string;
  readonly loop: string;
}

const FIGURE_SAMPLES: readonly FigureSample[] = [
  { figure: "pushUp", name: "Push-up", loop: "One repetition · 2 s" },
  {
    figure: "elevatedPushUp",
    name: "Elevated push-up",
    loop: "One repetition · 2 s",
  },
  { figure: "squat", name: "Bodyweight squat", loop: "One repetition · 2.2 s" },
  {
    figure: "curl",
    name: "Dumbbell biceps curl",
    loop: "One repetition · 2 s",
  },
  { figure: "plank", name: "Plank", loop: "Held, breathing · 2.4 s" },
  { figure: "crunch", name: "Crunch", loop: "One repetition · 1.8 s" },
];

export function GymFigureSection(): ReactElement {
  const tokensStartingWith = useGuideTokens();
  return (
    <GuideSection
      title="Gym figures"
      description="One character in the Print style shows each exercise. Under 100 px the drawing is simplified. With reduced motion, a figure rests on its hardest position."
    >
      <GuideGroup label="Every figure, animated, at 240 px and at 64 px">
        <ul className={styles["figureGrid"]}>
          {FIGURE_SAMPLES.map(({ figure, name, loop }) => (
            <li key={figure} className={styles["figureCell"]}>
              <div className={styles["figurePair"]}>
                <GymFigure
                  figure={figure}
                  label={`${name}, 240 px`}
                  size="lg"
                  motion="always"
                />
                <GymFigure
                  figure={figure}
                  label={`${name}, 64 px`}
                  size="sm"
                  motion="always"
                />
              </div>
              <p className={styles["figureName"]}>{name}</p>
              <p className={styles["sampleNote"]}>{loop}</p>
            </li>
          ))}
        </ul>
      </GuideGroup>
      <GuideGroup label="Neutral figure, for an exercise without a drawing">
        <div className={styles["figurePair"]}>
          <GymFigure figure={null} label="Neutral figure, 240 px" size="lg" />
          <GymFigure figure={null} label="Neutral figure, 64 px" size="sm" />
        </div>
      </GuideGroup>
      <GuideGroup label="In a list: still, moving on hover and on keyboard focus">
        <div className={styles["row"]}>
          {FIGURE_SAMPLES.map(({ figure, name }) => (
            <button
              key={figure}
              type="button"
              className={styles["figureRow"]}
              {...figureHost}
            >
              <GymFigure figure={figure} label={`${name}, in a list`} />
              <span>{name}</span>
            </button>
          ))}
        </div>
      </GuideGroup>
      <GuideGroup label="Figure tokens · outline, fills, headband and line widths">
        <ul className={styles["tokenGrid"]}>
          {tokensStartingWith("--figure-").map((token) => (
            <li key={token.name} className={styles["token"]}>
              <TokenCaption token={token} />
            </li>
          ))}
        </ul>
      </GuideGroup>
    </GuideSection>
  );
}
