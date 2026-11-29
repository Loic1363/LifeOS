import type { PlanOccurrence } from "@lifeos/contracts";
import { PenIcon } from "@solar-icons/react/linear/pen";
import type { ReactElement, ReactNode } from "react";
import {
  AreaMarker,
  Icon,
  IconButton,
  ProgressTrack,
  StateMarks,
} from "../../ui";
import styles from "./plans.module.css";
import type { PlanGroupView, PlanRowView } from "./plan-view";

export interface PlanSheetProps {
  groups: readonly PlanGroupView[];
  onEdit: (planId: number) => void;
  actionsOf: (occurrence: PlanOccurrence) => ReactNode;
}

interface RowProps {
  row: PlanRowView;
  onEdit: () => void;
  actionsOf: (occurrence: PlanOccurrence) => ReactNode;
}

function PlanRow({ row, onEdit, actionsOf }: RowProps): ReactElement {
  const { plan } = row;
  return (
    <li
      className={styles["row"]}
      aria-label={plan.name}
      data-status={plan.status}
    >
      <div className={styles["rowName"]}>
        <h3 className={styles["planName"]}>{plan.name}</h3>
        <p className={styles["note"]}>{row.rule}</p>
      </div>
      <div className={styles["rowNext"]} data-flagged={row.flagged}>
        <p className={styles["nextText"]}>{row.next}</p>
        {row.progress !== null && (
          <ProgressTrack
            fraction={row.progress}
            valueText={row.next}
            label={`Progress of ${plan.name}`}
          />
        )}
      </div>
      <div className={styles["rowStreak"]}>
        <p className={styles["streak"]}>{row.streak}</p>
        {row.recent.length > 0 && (
          <StateMarks
            label={`Last occurrences of ${plan.name}`}
            items={row.recent}
          />
        )}
      </div>
      <div className={styles["rowActions"]}>
        {row.actionable !== null && actionsOf(row.actionable)}
      </div>
      <div className={styles["rowEdit"]}>
        <IconButton
          icon={<Icon glyph={PenIcon} />}
          label={`Edit ${plan.name}`}
          onClick={onEdit}
        />
      </div>
    </li>
  );
}

export function PlanSheet({
  groups,
  onEdit,
  actionsOf,
}: PlanSheetProps): ReactElement {
  return (
    <div className={styles["sheet"]}>
      {groups.map((group) => (
        <section
          key={group.category}
          className={styles["group"]}
          aria-labelledby={`plans-${group.category}`}
        >
          <h2
            id={`plans-${group.category}`}
            className={styles["groupHead"]}
            data-tone={group.tone}
          >
            <AreaMarker area={group.tone} />
            {group.label}
            <span className={styles["groupCount"]}>{group.rows.length}</span>
          </h2>
          <ul className={styles["rows"]}>
            {group.rows.map((row) => (
              <PlanRow
                key={row.plan.id}
                row={row}
                actionsOf={actionsOf}
                onEdit={() => {
                  onEdit(row.plan.id);
                }}
              />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
