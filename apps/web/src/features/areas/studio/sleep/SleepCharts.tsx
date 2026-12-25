import type { ReactElement } from "react";
import { DayMatrix, SquareColumns, useWording } from "../../../../ui";
import type { SleepColumnsChart } from "./sleep-columns";
import type { SleepMatrixFigures } from "./sleep-matrices";
import type { FigureChip, MatrixReveal } from "../../../../ui";

export function SleepColumns({
  chart,
  names = "columns",
  shape = "square",
  emptyMessage,
}: {
  chart: SleepColumnsChart;
  names?: "columns" | "ends";
  shape?: "square" | "dot";
  emptyMessage?: string;
}): ReactElement {
  const { studioWindow } = useWording().messages;
  return (
    <SquareColumns
      title={chart.title}
      summary={chart.summary}
      chips={chart.chips}
      columns={chart.columns}
      step={chart.step}
      rows={chart.rows}
      target={chart.target}
      names={names}
      shape={shape}
      by={chart.by}
      inProgressLabel={studioWindow.inProgress}
      emptyMessage={emptyMessage ?? studioWindow.notEnoughDays}
    />
  );
}

export function SleepMatrix({
  figures,
  chips,
  lines,
  revealed,
  loupe = false,
}: {
  figures: SleepMatrixFigures;
  chips?: readonly FigureChip[];
  lines?: readonly string[];
  revealed?: MatrixReveal;
  loupe?: boolean;
}): ReactElement {
  const { studioWindow } = useWording().messages;
  return (
    <DayMatrix
      {...figures}
      chips={chips}
      lines={lines}
      revealed={revealed}
      loupe={loupe}
      emptyMessage={studioWindow.notEnoughDays}
    />
  );
}
