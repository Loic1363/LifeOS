import { STATISTICS_SERIES, type StatisticsSeriesKey } from "@lifeos/contracts";
import { AddCircleIcon } from "@solar-icons/react/linear/add-circle";
import { CloseCircleIcon } from "@solar-icons/react/linear/close-circle";
import type { ReactElement } from "react";
import { Icon, IconButton, PillMenu, SeriesSwatch } from "../../ui";
import {
  FEWEST_SERIES,
  MOST_SERIES,
  SMOOTHED_NOTE,
  type SeriesView,
} from "./insights-view";
import { SERIES_LABELS } from "./series-catalogue";
import styles from "./insights.module.css";

const ADD_SERIES = "Add series";

export interface SeriesPickerProps {
  views: readonly SeriesView[];
  onChoose: (series: readonly StatisticsSeriesKey[]) => void;
}

export function SeriesPicker({
  views,
  onChoose,
}: SeriesPickerProps): ReactElement {
  const chosen = views.map((view) => view.key);
  const optionsWith = (kept: StatisticsSeriesKey | null) =>
    STATISTICS_SERIES.filter(
      (key) => key === kept || !chosen.includes(key),
    ).map((key) => ({ value: key, label: SERIES_LABELS[key] }));

  return (
    <ul className={styles["legend"]} aria-label="Series of the chart">
      {views.map((view) => (
        <li key={view.key} className={styles["legendItem"]}>
          <PillMenu
            label="Series"
            value={view.key}
            options={optionsWith(view.key)}
            icon={<SeriesSwatch area={view.area} pattern={view.pattern} />}
            onChange={(key) => {
              onChoose(chosen.map((each) => (each === view.key ? key : each)));
            }}
          />
          <span className={styles["range"]}>{view.range}</span>
          {views.length > FEWEST_SERIES && (
            <IconButton
              icon={<Icon glyph={CloseCircleIcon} />}
              label={`Remove ${view.label}`}
              onClick={() => {
                onChoose(chosen.filter((key) => key !== view.key));
              }}
            />
          )}
        </li>
      ))}
      <li className={styles["legendItem"]}>
        {views.length < MOST_SERIES && (
          <PillMenu<string>
            label="Chart"
            value={ADD_SERIES}
            options={optionsWith(null)}
            icon={<Icon glyph={AddCircleIcon} />}
            onChange={(name) => {
              const added = STATISTICS_SERIES.find((key) => key === name);
              if (added !== undefined) {
                onChoose([...chosen, added]);
              }
            }}
          />
        )}
        {views.some((view) => view.averages !== null) && (
          <span className={styles["quiet"]}>{SMOOTHED_NOTE}</span>
        )}
      </li>
    </ul>
  );
}
