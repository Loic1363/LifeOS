import { DEFAULT_DRINKS_LAYOUT, DRINKS_LAYOUTS } from "@lifeos/contracts";
import type { ReactElement } from "react";
import { useSettings } from "../../data";
import { SegmentedControl, useWording } from "../../ui";
import styles from "./settings.module.css";
import { useSettingChoice } from "./use-setting-choice";

export function DrinksLayoutChoice(): ReactElement {
  const words = useWording().messages.settings.appearance.drinksLayout;
  const stored = useSettings().data?.drinksLayout ?? DEFAULT_DRINKS_LAYOUT;
  const { chosenId, failed, choose } = useSettingChoice("drinksLayout", stored);
  return (
    <div className={styles["choice"]}>
      <h3 className={styles["choiceTitle"]}>{words.title}</h3>
      <p className={styles["note"]}>{words.description}</p>
      <div>
        <SegmentedControl
          label={words.title}
          options={DRINKS_LAYOUTS.map((layout) => ({
            value: layout,
            label: words.names[layout],
          }))}
          value={chosenId}
          onChange={choose}
        />
      </div>
      {failed && (
        <p className={styles["error"]} role="alert">
          {words.saveFailed}
        </p>
      )}
    </div>
  );
}
