import type { ReactElement } from "react";
import { MiniMatrix, MiniRanges, MiniStacks, MiniStages } from "../../../../ui";
import type { SleepTabChart as Chart } from "./sleep-tab-summaries";

export function SleepTabChart({ chart }: { chart: Chart }): ReactElement {
  switch (chart.kind) {
    case "stages":
      return <MiniStages stages={chart.stages} />;
    case "matrix":
      return <MiniMatrix weeks={chart.weeks} />;
    case "stacks":
      return <MiniStacks nights={chart.nights} />;
    case "ranges":
      return <MiniRanges nights={chart.nights} scale={chart.scale} />;
  }
}
