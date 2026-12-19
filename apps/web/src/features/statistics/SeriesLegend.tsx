import type { StatisticsSeriesKey } from "@lifeos/contracts";
import { useId, useRef, type ReactElement } from "react";
import { AreaMarker, SeriesSwatch, useWording } from "../../ui";
import styles from "./all-series.module.css";
import {
  seriesGroups,
  type CatalogueSeries,
  type SeriesGroup,
} from "./series-catalogue";
import { toggledSeries, type SeriesSelection } from "./series-selection";
import type { BroughtSeries } from "./use-brought-series";

const TOUCH = "touch";

export interface SeriesLegendProps {
  selected: SeriesSelection;
  forward: BroughtSeries;
  note: string;
  onSelect: (selected: SeriesSelection) => void;
}

interface EntryProps {
  entry: CatalogueSeries;
  shown: boolean;
  forward: BroughtSeries;
  onToggle: (key: StatisticsSeriesKey) => void;
}

function LegendEntry({
  entry: { key, label, area, pattern },
  shown,
  forward,
  onToggle,
}: EntryProps): ReactElement {
  const pointer = useRef<string | null>(null);
  return (
    <button
      type="button"
      className={styles["entry"]}
      aria-pressed={shown}
      onPointerDown={({ pointerType }) => {
        pointer.current = pointerType;
      }}
      onPointerEnter={({ pointerType }) => {
        if (pointerType !== TOUCH) {
          forward.bring(key);
        }
      }}
      onPointerLeave={({ pointerType }) => {
        if (pointerType !== TOUCH) {
          forward.release();
        }
      }}
      onFocus={({ currentTarget }) => {
        if (currentTarget.matches(":focus-visible")) {
          forward.bring(key);
        }
      }}
      onBlur={forward.release}
      onClick={() => {
        onToggle(key);
        if (!shown && pointer.current === TOUCH) {
          forward.bringUntilNextTap(key);
        }
        pointer.current = null;
      }}
    >
      <SeriesSwatch area={area} pattern={pattern} />
      {label}
    </button>
  );
}

function LegendGroup({
  group,
  selected,
  forward,
  onToggle,
}: Pick<SeriesLegendProps, "selected" | "forward"> & {
  group: SeriesGroup;
  onToggle: (key: StatisticsSeriesKey) => void;
}): ReactElement {
  const titleId = useId();
  return (
    <div className={styles["group"]} role="group" aria-labelledby={titleId}>
      <span id={titleId} className={styles["groupTitle"]}>
        <AreaMarker area={group.area} />
        {group.label}
      </span>
      {group.series.map((entry) => (
        <LegendEntry
          key={entry.key}
          entry={entry}
          shown={selected.includes(entry.key)}
          forward={forward}
          onToggle={onToggle}
        />
      ))}
    </div>
  );
}

export function SeriesLegend({
  selected,
  forward,
  note,
  onSelect,
}: SeriesLegendProps): ReactElement {
  const wording = useWording();
  return (
    <div
      className={styles["legend"]}
      role="group"
      aria-label={wording.messages.statistics.overview.seriesOfChart}
    >
      <div className={styles["groups"]}>
        {seriesGroups(wording).map((group) => (
          <LegendGroup
            key={group.area}
            group={group}
            selected={selected}
            forward={forward}
            onToggle={(key) => {
              onSelect(toggledSeries(selected, key));
            }}
          />
        ))}
      </div>
      <p className={styles["note"]}>{note}</p>
    </div>
  );
}
