import type { ReactElement } from "react";
import { LANGUAGE_NAMES, LANGUAGES } from "../../language";
import { SegmentedControl, useWording } from "../../ui";
import { useLanguageChoice } from "./LanguageChoiceProvider";
import styles from "./settings.module.css";
import { SettingsSection } from "./SettingsSection";

const OPTIONS = LANGUAGES.map((language) => ({
  value: language,
  label: LANGUAGE_NAMES[language],
  language,
}));

export function LanguageSection(): ReactElement {
  const { language, failed, choose } = useLanguageChoice();
  const { title, description, saveFailed } =
    useWording().messages.settings.language;
  return (
    <SettingsSection title={title} description={description}>
      <div>
        <SegmentedControl
          label={title}
          options={OPTIONS}
          value={language}
          onChange={choose}
        />
      </div>
      {failed && (
        <p className={styles["error"]} role="alert">
          {saveFailed}
        </p>
      )}
    </SettingsSection>
  );
}
