import type { ReactElement, ReactNode } from "react";
import {
  formatAbv,
  formatDrinks,
  formatDrinksOfMax,
  formatStandardUnits,
  formatCups,
  formatDate,
  formatDayMonthYear,
  formatDistance,
  formatDuration,
  formatHeartRate,
  formatPace,
  formatShortDate,
  formatSteps,
  formatTimeAgo,
  formatTimeRange,
  formatTime,
  formatVolume,
  formatWeight,
  formatWeightChange,
} from "../../style";
import { GuideGroup, GuideSection, TokenCaption } from "./guide-layout";
import { useGuideTokens } from "./guide-tokens";
import styles from "./style-guide.module.css";

const SAMPLE_BAR_COUNT = 8;

const sampleBars = Array.from(
  { length: SAMPLE_BAR_COUNT },
  (_, index) => index,
);

function Bars({ emphasized }: { emphasized: boolean }): ReactElement {
  return (
    <span className={styles["bars"]} data-emphasized={emphasized}>
      {sampleBars.map((bar) => (
        <span key={bar} className={styles["bar"]} />
      ))}
    </span>
  );
}

interface ChartSwatch {
  readonly label: string;
  readonly sample: ReactNode;
}

const CHART_SWATCHES: readonly ChartSwatch[] = [
  { label: "Thin neutral line", sample: <span className={styles["line"]} /> },
  {
    label: "Dashed projection",
    sample: (
      <svg className={styles["projection"]} aria-hidden="true">
        <line x1="0%" y1="50%" x2="100%" y2="50%" />
      </svg>
    ),
  },
  {
    label: "Weight outside the corridor",
    sample: <span className={styles["outsideLine"]} />,
  },
  { label: "Neutral bars", sample: <Bars emphasized={false} /> },
  { label: "Emphasized recent bars", sample: <Bars emphasized /> },
  {
    label: "Dashed marker",
    sample: (
      <svg className={styles["marker"]} aria-hidden="true">
        <line x1="50%" y1="0%" x2="50%" y2="100%" />
      </svg>
    ),
  },
  {
    label: "Gridlines",
    sample: (
      <span className={styles["gridlines"]}>
        <span />
        <span />
        <span />
      </span>
    ),
  },
];

export function SurfaceSection(): ReactElement {
  const tokensStartingWith = useGuideTokens();
  return (
    <GuideSection
      title="Hatched surface and chart tokens"
      description="The hatched surface marks empty or missing data. Chart tokens color and size the chart components."
    >
      <GuideGroup label="Hatched surface">
        <div className={styles["hatched"]} data-testid="hatched-surface" />
        <ul className={styles["stack"]}>
          {tokensStartingWith("--surface-").map((token) => (
            <li key={token.name}>
              <TokenCaption token={token} />
            </li>
          ))}
        </ul>
      </GuideGroup>
      <GuideGroup label="Chart swatches">
        <ul className={styles["cardGrid"]}>
          {CHART_SWATCHES.map((swatch) => (
            <li key={swatch.label} className={styles["chartSwatch"]}>
              <span className={styles["chartSample"]}>{swatch.sample}</span>
              <span className={styles["chartLabel"]}>{swatch.label}</span>
            </li>
          ))}
        </ul>
      </GuideGroup>
      <GuideGroup label="Chart tokens">
        <ul className={styles["tokenGrid"]}>
          {tokensStartingWith("--chart-").map((token) => (
            <li key={token.name} className={styles["token"]}>
              <TokenCaption token={token} />
            </li>
          ))}
        </ul>
      </GuideGroup>
    </GuideSection>
  );
}

const SAMPLE_MOMENT = new Date(2026, 10, 11, 14, 0);

const FORMAT_SAMPLES = [
  { label: "Time", name: "formatTime", text: formatTime(SAMPLE_MOMENT) },
  { label: "Date", name: "formatDate", text: formatDate(SAMPLE_MOMENT) },
  {
    label: "Short date",
    name: "formatShortDate",
    text: formatShortDate(SAMPLE_MOMENT),
  },
  {
    label: "Day, month and year",
    name: "formatDayMonthYear",
    text: formatDayMonthYear(SAMPLE_MOMENT),
  },
  {
    label: "Time range",
    name: "formatTimeRange",
    text: formatTimeRange("19:30", "23:45"),
  },
  {
    label: "Time ago",
    name: "formatTimeAgo",
    text: formatTimeAgo(
      SAMPLE_MOMENT,
      new Date(SAMPLE_MOMENT.getTime() + 12 * 60_000),
    ),
  },
] as const;

export function FormatSection(): ReactElement {
  return (
    <GuideSection
      title="Date and time formats"
      description="Times use the 24-hour format and dates the day-month order."
    >
      <dl className={styles["tokenGrid"]}>
        {FORMAT_SAMPLES.map((sample) => (
          <div key={sample.name} className={styles["format"]}>
            <dt className={styles["groupLabel"]}>
              {sample.label} · {sample.name}
            </dt>
            <dd className={styles["formatText"]}>{sample.text}</dd>
          </div>
        ))}
      </dl>
    </GuideSection>
  );
}

const QUANTITY_SAMPLES = [
  {
    label: "Volume under a liter",
    name: "formatVolume",
    text: formatVolume(830),
  },
  {
    label: "Volume from a liter",
    name: "formatVolume",
    text: formatVolume(1330),
  },
  {
    label: "Alcoholic drinks",
    name: "formatDrinks",
    text: formatDrinks(3),
  },
  {
    label: "One alcoholic drink",
    name: "formatDrinks",
    text: formatDrinks(1),
  },
  {
    label: "Drinks against the weekly max",
    name: "formatDrinksOfMax",
    text: formatDrinksOfMax(3, 7),
  },
  {
    label: "Standard units, secondary detail",
    name: "formatStandardUnits",
    text: formatStandardUnits(8.580375),
  },
  { label: "Weight", name: "formatWeight", text: formatWeight(82.45) },
  {
    label: "Weight change",
    name: "formatWeightChange",
    text: formatWeightChange(-0.35),
  },
  { label: "Coffee", name: "formatCups", text: formatCups(2) },
  { label: "ABV", name: "formatAbv", text: formatAbv(8.5) },
  {
    label: "Duration",
    name: "formatDuration",
    text: formatDuration(7 * 3600 + 12 * 60),
  },
  { label: "Pace", name: "formatPace", text: formatPace(322) },
  {
    label: "Distance from a kilometer",
    name: "formatDistance",
    text: formatDistance(8200),
  },
  {
    label: "Distance under a kilometer",
    name: "formatDistance",
    text: formatDistance(850),
  },
  { label: "Steps", name: "formatSteps", text: formatSteps(9842) },
  { label: "Heart rate", name: "formatHeartRate", text: formatHeartRate(52) },
] as const;

export function QuantityFormatSection(): ReactElement {
  return (
    <GuideSection
      title="Quantity formats"
      description="Volumes read in centiliters under a liter and in liters from it, distances in meters under a kilometer and in kilometers from it. Steps group thousands. Numbers never carry trailing zeros."
    >
      <dl className={styles["tokenGrid"]}>
        {QUANTITY_SAMPLES.map((sample) => (
          <div key={sample.label} className={styles["format"]}>
            <dt className={styles["groupLabel"]}>
              {sample.label} · {sample.name}
            </dt>
            <dd className={styles["formatText"]}>{sample.text}</dd>
          </div>
        ))}
      </dl>
    </GuideSection>
  );
}
