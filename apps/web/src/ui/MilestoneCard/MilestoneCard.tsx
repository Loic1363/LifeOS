import { useId, type ReactElement } from "react";
import { AreaMarker, type MarkerArea } from "../AreaMarker/AreaMarker";
import type { CardSurface } from "../card-surface";
import { ProgressTrack, type ProgressThickness } from "../charts/ProgressBar";
import {
  HighlightList,
  type HighlightItem,
} from "../HighlightList/HighlightList";
import { useFittingRows } from "../fitting/use-fitting-rows";
import styles from "./MilestoneCard.module.css";

export type HighlightsFit = "all" | "space";

const HIGHLIGHT_ROW = "li";

export interface MilestoneRemaining {
  figure?: string;
  text: string;
  estimate?: string;
}

export interface Milestone {
  marker?: MarkerArea;
  title: string;
  fraction: number;
  valueText: string;
  detail: string;
  remaining?: MilestoneRemaining;
}

export interface MilestoneCardProps {
  label: string;
  milestone?: Milestone;
  highlightsLabel: string;
  highlights: readonly HighlightItem[];
  empty: string;
  surface?: CardSurface;
  track?: ProgressThickness;
  separated?: boolean;
  highlightsFit?: HighlightsFit;
}

function RemainingLine({
  remaining,
}: {
  remaining: MilestoneRemaining;
}): ReactElement {
  return (
    <p className={styles["remaining"]}>
      <span>
        {remaining.figure !== undefined && (
          <>
            <span className={styles["remainingFigure"]}>
              {remaining.figure}
            </span>{" "}
          </>
        )}
        {remaining.text}
      </span>
      {remaining.estimate !== undefined && <span>{remaining.estimate}</span>}
    </p>
  );
}

function MilestoneBlock({
  label,
  milestone,
  surface,
  track,
}: {
  label: string;
  milestone: Milestone;
  surface: CardSurface;
  track: ProgressThickness;
}): ReactElement {
  const titleId = useId();
  const { remaining } = milestone;
  return (
    <div className={styles["block"]} data-entrance-order="last">
      <h3 className={styles["label"]}>{label}</h3>
      <p id={titleId} className={styles["title"]}>
        <AreaMarker area={milestone.marker ?? "neutral"} size="md" />
        {milestone.title}
      </p>
      <ProgressTrack
        fraction={milestone.fraction}
        valueText={milestone.valueText}
        labelledBy={titleId}
        thickness={track}
        area={track === "thick" ? milestone.marker : undefined}
      />
      {surface === "plain" && remaining !== undefined ? (
        <RemainingLine remaining={remaining} />
      ) : (
        <p className={styles["detail"]}>{milestone.detail}</p>
      )}
    </div>
  );
}

function highlightsSignature(items: readonly HighlightItem[]): string {
  return items
    .map((item) =>
      [item.key, item.title, item.value ?? "", item.detail ?? ""].join(" "),
    )
    .join("|");
}

function Highlights({
  label,
  items,
  fit,
}: {
  label: string;
  items: readonly HighlightItem[];
  fit: HighlightsFit;
}): ReactElement {
  const fitting = fit === "space";
  const { region, shown } = useFittingRows<HTMLDivElement>(
    fitting,
    HIGHLIGHT_ROW,
    highlightsSignature(items),
    items.length,
  );
  return (
    <div
      ref={region}
      className={styles["block"]}
      data-fit={fitting ? "space" : undefined}
      data-empty={fitting ? shown === 0 : undefined}
    >
      <h3 className={styles["label"]}>{label}</h3>
      <HighlightList
        label={label}
        items={items}
        {...(fitting ? { shown } : {})}
      />
    </div>
  );
}

export function MilestoneCard({
  label,
  milestone,
  highlightsLabel,
  highlights,
  empty,
  surface = "card",
  track = "regular",
  separated = true,
  highlightsFit = "all",
}: MilestoneCardProps): ReactElement {
  const hasHighlights = highlights.length > 0;
  return (
    <article
      className={styles["card"]}
      data-surface={surface}
      data-separated={separated}
      data-highlights-fit={highlightsFit === "space" ? "space" : undefined}
    >
      {milestone !== undefined && (
        <MilestoneBlock
          label={label}
          milestone={milestone}
          surface={surface}
          track={track}
        />
      )}
      {hasHighlights && (
        <Highlights
          label={highlightsLabel}
          items={highlights}
          fit={highlightsFit}
        />
      )}
      {milestone === undefined && !hasHighlights && (
        <p className={styles["empty"]}>{empty}</p>
      )}
    </article>
  );
}
