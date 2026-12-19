import type { ScorePillarKey } from "@lifeos/contracts";
import { useId, useState, type ReactElement } from "react";
import { ProgressBreakdownPanel, RingGauge, useWording } from "../../../ui";
import type { PillarRingView } from "./source-hero";
import styles from "./source-hero.module.css";

export interface PillarRingsProps {
  rings: readonly PillarRingView[];
  onIsolate: (key: ScorePillarKey | null) => void;
}

function PillarRing({
  ring,
  onIsolate,
}: {
  ring: PillarRingView;
  onIsolate: (key: ScorePillarKey | null) => void;
}): ReactElement {
  const breakdownId = useId();
  const [open, setOpen] = useState(false);
  const show = (): void => {
    setOpen(true);
    onIsolate(ring.key);
  };
  const hide = (): void => {
    setOpen(false);
    onIsolate(null);
  };
  return (
    <div
      className={styles["ring"]}
      role="group"
      tabIndex={0}
      aria-label={ring.description}
      aria-describedby={ring.breakdown === null ? undefined : breakdownId}
      data-pillar={ring.key}
      data-open={open}
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={hide}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          setOpen(false);
        }
      }}
    >
      <RingGauge
        fraction={ring.fraction}
        area={ring.area}
        text={ring.percentText}
      />
      <span className={styles["ringText"]}>
        <span className={styles["ringName"]}>{ring.label}</span>
        <span className={styles["ringPoints"]}>{ring.pointsText}</span>
      </span>
      {ring.breakdown !== null && (
        <ProgressBreakdownPanel
          id={breakdownId}
          breakdown={ring.breakdown}
          open={open}
        />
      )}
    </div>
  );
}

export function PillarRings({
  rings,
  onIsolate,
}: PillarRingsProps): ReactElement {
  const { pillars } = useWording().messages.today.regions;
  return (
    <div className={styles["rings"]} aria-label={pillars} role="group">
      {rings.map((ring) => (
        <PillarRing key={ring.key} ring={ring} onIsolate={onIsolate} />
      ))}
    </div>
  );
}
