import type { ReactElement } from "react";
import {
  type CharacterTraits,
  PixelCharacter,
  RESTING_TRAITS,
  SCENE_NAMES,
  STAGE_NAMES,
  STAGE_NUMBERS,
} from "../../ui";
import { GuideGroup, GuideSection } from "./guide-layout";
import styles from "./style-guide.module.css";

const AVERAGE_MONTH: CharacterTraits = {
  sleep: 1,
  weight: 1,
  activity: 1,
  social: 1,
  gym: 1,
  learning: 1,
};

const BAD_MONTH: CharacterTraits = {
  sleep: 0,
  weight: 0,
  activity: 0,
  social: 0,
  gym: 0,
  learning: 0,
};

const GREAT_MONTH: CharacterTraits = {
  sleep: 2,
  weight: 2,
  activity: 2,
  social: 2,
  gym: 2,
  learning: 1,
};

interface TraitSample {
  readonly name: string;
  readonly traits: CharacterTraits;
}

interface TraitRow {
  readonly trait: string;
  readonly samples: readonly TraitSample[];
}

const sample = (
  name: string,
  change: Partial<CharacterTraits>,
): TraitSample => ({
  name,
  traits: { ...RESTING_TRAITS, ...change },
});

const TRAIT_ROWS: readonly TraitRow[] = [
  {
    trait: "Sleep, under the eye",
    samples: [
      sample("Heavy shadows", { sleep: 0 }),
      sample("Light shadows", { sleep: 1 }),
      sample("Rested", { sleep: 2 }),
    ],
  },
  {
    trait: "Weight, the silhouette and the waist band",
    samples: [
      sample("Heavier", { weight: 0 }),
      sample("Middle", { weight: 1 }),
      sample("Lean", { weight: 2 }),
    ],
  },
  {
    trait: "Social, the posture and the neck band",
    samples: [
      sample("Hunched", { social: 0 }),
      sample("Neutral", { social: 1 }),
      sample("Upright and open", { social: 2 }),
    ],
  },
  {
    trait: "Gym, the arms and the wristband",
    samples: [
      sample("Soft", { gym: 0 }),
      sample("Middle", { gym: 1 }),
      sample("Defined", { gym: 2 }),
    ],
  },
  {
    trait: "Activity, the walk: hover, focus or tap a figure",
    samples: [
      sample("Slow, with a breath puff", { activity: 0 }),
      sample("Normal", { activity: 1 }),
      sample("Brisk", { activity: 2 }),
    ],
  },
  {
    trait: "Learning, the glasses",
    samples: [
      sample("No glasses", { learning: 0 }),
      sample("Glasses", { learning: 1 }),
    ],
  },
];

const MONTHS: readonly TraitSample[] = [
  { name: "A bad month", traits: BAD_MONTH },
  { name: "An average month", traits: AVERAGE_MONTH },
  { name: "A great month", traits: GREAT_MONTH },
];

const SCENE_SCALE = 3;
const TRAIT_SCALE = 4;
const OUTLINE_SCALE = 3;
const TRAIT_STAGE = 7;
const MONTH_STAGE = 4;

export function PixelCharacterSection(): ReactElement {
  return (
    <GuideSection
      title="Pixel character"
      description="One character in seven stages, drawn to a canvas at whole-number scales. Each trait has its place and its area colour. It idles by itself and walks on hover, keyboard focus or tap; with reduced motion it rests on one frame. Any part can be replaced by a file of the artwork folder."
    >
      <GuideGroup label="The seven stages in their scenes, at 3×">
        <ul className={styles["pixelGrid"]}>
          {STAGE_NUMBERS.map((stage) => (
            <li key={stage} className={styles["figureCell"]}>
              <PixelCharacter
                stage={stage}
                traits={AVERAGE_MONTH}
                scale={SCENE_SCALE}
                label={`Stage ${String(stage)}, ${STAGE_NAMES[stage]}, in its scene`}
                withScene
              />
              <p className={styles["figureName"]}>
                {`${String(stage)} · ${STAGE_NAMES[stage]}`}
              </p>
              <p className={styles["sampleNote"]}>{SCENE_NAMES[stage]}</p>
            </li>
          ))}
        </ul>
      </GuideGroup>
      {TRAIT_ROWS.map(({ trait, samples }) => (
        <GuideGroup key={trait} label={`${trait}, at 4×`}>
          <ul className={styles["pixelGrid"]}>
            {samples.map(({ name, traits }) => (
              <li key={name} className={styles["figureCell"]}>
                <PixelCharacter
                  stage={TRAIT_STAGE}
                  traits={traits}
                  scale={TRAIT_SCALE}
                  label={`${trait}: ${name}`}
                />
                <p className={styles["sampleNote"]}>{name}</p>
              </li>
            ))}
          </ul>
        </GuideGroup>
      ))}
      <GuideGroup label="A whole month on stage 4, at 4×">
        <ul className={styles["pixelGrid"]}>
          {MONTHS.map(({ name, traits }) => (
            <li key={name} className={styles["figureCell"]}>
              <PixelCharacter
                stage={MONTH_STAGE}
                traits={traits}
                scale={TRAIT_SCALE}
                label={`${name}, stage 4`}
                withScene
              />
              <p className={styles["sampleNote"]}>{name}</p>
            </li>
          ))}
        </ul>
      </GuideGroup>
      <GuideGroup label="The next stage as a grey outline, still, at 3×">
        <ul className={styles["pixelGrid"]}>
          {STAGE_NUMBERS.map((stage) => (
            <li key={stage} className={styles["figureCell"]}>
              <PixelCharacter
                stage={stage}
                scale={OUTLINE_SCALE}
                label={`Outline of stage ${String(stage)}`}
                outline
              />
              <p className={styles["sampleNote"]}>{STAGE_NAMES[stage]}</p>
            </li>
          ))}
        </ul>
      </GuideGroup>
    </GuideSection>
  );
}
