import type { CalendarDateText, DrinkTimes } from "@lifeos/contracts";
import { useState, type ReactElement } from "react";
import type { Wording } from "../../style";
import {
  ChipGroup,
  CounterRow,
  InlineNumberEdit,
  PanelSection,
  TimeField,
  useWording,
} from "../../ui";
import { isAbvText, parseDecimal } from "./day-draft";
import {
  drinkGroups,
  isAlcoholic,
  type DrinkGroup,
  type DrinkKind,
} from "./drink-catalog";
import {
  addServing,
  canAddServing,
  lineKey,
  linesOfType,
  quantityOf,
  removeServing,
  usualSize,
  type DrinkLine,
  type DrinkLineIdentity,
} from "./drink-lines";
import {
  forgetLatestDrink,
  holdsAlcohol,
  lastDrinkOfDay,
  laterThanNow,
  moveLastDrinkOfDay,
  recordDrink,
} from "./drink-times";
import {
  alcoholLine,
  currentPeriod,
  drinkTotal,
  drinksSummary,
  sizePillLabel,
  type AlcoholDay,
  type AlcoholPeriod,
  type AlcoholWeek,
} from "./entry-summaries";
import { fieldKeys, type FieldErrors } from "./field-errors";
import styles from "./entry-panel.module.css";

export type DrinksChange = (
  lines: readonly DrinkLine[],
  times: DrinkTimes,
) => void;

export interface DrinksSectionProps {
  date: CalendarDateText;
  lines: readonly DrinkLine[];
  times: DrinkTimes;
  errors: FieldErrors;
  alcoholDay: AlcoholDay | undefined;
  alcoholWeek: AlcoholWeek | undefined;
  alcoholPeriod?: AlcoholPeriod;
  editsLastDrink?: boolean;
  now?: () => Date;
  onChange: DrinksChange;
}

interface DrinkTileProps {
  kind: DrinkKind;
  date: CalendarDateText;
  lines: readonly DrinkLine[];
  times: DrinkTimes;
  errors: FieldErrors;
  now: () => Date;
  onChange: DrinksChange;
}

const ABV_UNKNOWN = "– %";

const currentTime = (): Date => new Date();

function addDrink(
  {
    lines,
    times,
    date,
    now,
    onChange,
  }: Omit<DrinkTileProps, "kind" | "errors">,
  line: DrinkLineIdentity,
): void {
  if (canAddServing(lines, line)) {
    onChange(
      addServing(lines, line),
      recordDrink(times, line.type, date, now()),
    );
  }
}

function removeDrink(
  {
    lines,
    times,
    onChange,
  }: Pick<DrinkTileProps, "lines" | "times" | "onChange">,
  line: DrinkLineIdentity,
): void {
  onChange(removeServing(lines, line), forgetLatestDrink(times, line.type));
}

interface LastDrinkProps extends Omit<DrinkTileProps, "kind" | "errors"> {
  startsEditing: boolean;
}

function LastDrink({
  date,
  lines,
  times,
  now,
  startsEditing,
  onChange,
}: LastDrinkProps): ReactElement | null {
  const wording = useWording();
  const words = wording.messages.entry.drinks;
  if (!holdsAlcohol(lines)) {
    return null;
  }
  return (
    <p className={styles["lastDrink"]}>
      <span aria-hidden="true">·</span>
      {words.lastDrinkAt}{" "}
      <TimeField
        label={words.lastDrinkAt}
        value={lastDrinkOfDay(times)}
        startsEditing={startsEditing}
        validate={(time) => laterThanNow(date, time, now(), wording)}
        onCommit={(time) => {
          onChange(lines, moveLastDrinkOfDay(times, lines, date, time));
        }}
      />
    </p>
  );
}

function subLineName(
  line: DrinkLine,
  { formats: { formatAbv, formatVolume } }: Wording,
): string {
  const size = line.sizeMl === null ? "" : formatVolume(line.sizeMl);
  const abv = line.abvPercent === null ? "" : formatAbv(line.abvPercent);
  return [size, abv].filter((part) => part !== "").join(" · ");
}

function SizePills({
  kind,
  sizeMl,
  lines,
  active,
  abvMissing,
  onSelect,
}: {
  kind: DrinkKind;
  sizeMl: number | null;
  lines: readonly DrinkLine[];
  active: DrinkLineIdentity;
  abvMissing: boolean;
  onSelect: (sizeMl: number) => void;
}): ReactElement {
  const wording = useWording();
  const words = wording.messages.entry.drinks;
  return (
    <ChipGroup
      label={words.size(words.kinds[kind.type])}
      value={String(sizeMl)}
      options={kind.sizesMl.map((size) => ({
        value: String(size),
        ...sizePillLabel(kind.type, size, wording),
        count:
          abvMissing || size === sizeMl
            ? 0
            : quantityOf(lines, { ...active, sizeMl: size }),
      }))}
      onChange={(size) => {
        onSelect(Number(size));
      }}
    />
  );
}

function OtherServings({
  otherLines,
  ...tile
}: DrinkTileProps & {
  otherLines: readonly DrinkLine[];
}): ReactElement {
  const wording = useWording();
  const { kind, lines, errors } = tile;
  const kindName = wording.messages.entry.drinks.kinds[kind.type];
  return (
    <>
      {otherLines.map((line) => {
        const error = errors[fieldKeys.drinkLine(lineKey(line))];
        return (
          <div key={lineKey(line)} className={styles["subLine"]}>
            <CounterRow
              label={`${kindName} ${subLineName(line, wording)}`}
              name={subLineName(line, wording)}
              density="sub"
              quantity={line.quantity}
              canIncrease={canAddServing(lines, line)}
              onIncrease={() => {
                addDrink(tile, line);
              }}
              onDecrease={() => {
                removeDrink(tile, line);
              }}
            />
            {error !== undefined && (
              <p className={styles["lineError"]} role="alert">
                {error}
              </p>
            )}
          </div>
        );
      })}
    </>
  );
}

function DrinkTile(tile: DrinkTileProps): ReactElement {
  const wording = useWording();
  const words = wording.messages.entry.drinks;
  const { kind, lines, errors } = tile;
  const kindName = words.kinds[kind.type];
  const [sizeMl, setSizeMl] = useState(() =>
    usualSize(lines, kind.type, kind.defaultAbvPercent, kind.defaultSizeMl),
  );
  const [abvText, setAbvText] = useState(
    kind.defaultAbvPercent === null
      ? ""
      : wording.formats.formatFieldNumber(kind.defaultAbvPercent),
  );
  const alcoholic = isAlcoholic(kind);
  const abvPercent = alcoholic ? parseDecimal(abvText) : null;
  const abvMissing = alcoholic && abvPercent === null;
  const ownLines = linesOfType(lines, kind.type);
  const active: DrinkLineIdentity = { type: kind.type, sizeMl, abvPercent };
  const otherLines = ownLines.filter(
    (line) => abvMissing || line.abvPercent !== abvPercent,
  );
  const activeError = errors[fieldKeys.drinkLine(lineKey(active))];
  const total = drinkTotal(kind, lines, wording);
  const hasPills = kind.sizesMl.length > 0;
  const lineErrors = [
    ...(abvMissing ? [words.numberNeeded] : []),
    ...(activeError === undefined ? [] : [activeError]),
  ];

  return (
    <div className={styles["tile"]}>
      <CounterRow
        label={kindName}
        density="tile"
        {...(total === null ? {} : { detail: total, highlight: "drinks" })}
        quantity={abvMissing ? 0 : quantityOf(lines, active)}
        canIncrease={!abvMissing && canAddServing(lines, active)}
        onIncrease={() => {
          addDrink(tile, active);
        }}
        onDecrease={() => {
          removeDrink(tile, active);
        }}
        {...(otherLines.length === 0
          ? {}
          : {
              extra: <OtherServings {...tile} otherLines={otherLines} />,
            })}
      >
        {hasPills || alcoholic ? (
          <>
            {hasPills ? (
              <SizePills
                kind={kind}
                sizeMl={sizeMl}
                lines={lines}
                active={active}
                abvMissing={abvMissing}
                onSelect={setSizeMl}
              />
            ) : (
              <span />
            )}
            {alcoholic && (
              <InlineNumberEdit
                label={words.abv(kindName)}
                value={abvText}
                display={
                  abvPercent === null
                    ? ABV_UNKNOWN
                    : wording.formats.formatAbv(abvPercent)
                }
                suffix="%"
                invalid={abvMissing}
                accepts={isAbvText}
                onCommit={setAbvText}
              />
            )}
          </>
        ) : undefined}
      </CounterRow>
      {lineErrors.map((error) => (
        <p key={error} className={styles["lineError"]} role="alert">
          {error}
        </p>
      ))}
    </div>
  );
}

interface DrinkGroupTilesProps extends Omit<DrinkTileProps, "kind"> {
  group: DrinkGroup;
  editsLastDrink: boolean;
}

function DrinkGroupTiles({
  group,
  editsLastDrink,
  ...props
}: DrinkGroupTilesProps): ReactElement {
  const { groups } = useWording().messages.entry.drinks;
  return (
    <div className={styles["drinkGroup"]}>
      <div className={styles["groupHead"]}>
        <h4 className={styles["groupLabel"]}>{groups[group.name]}</h4>
        {group.name === "alcohol" && (
          <LastDrink {...props} startsEditing={editsLastDrink} />
        )}
      </div>
      <div className={styles["tiles"]}>
        {group.kinds.map((kind) => (
          <DrinkTile key={kind.type} {...props} kind={kind} />
        ))}
      </div>
    </div>
  );
}

function AlcoholSummaryLine({
  alcoholDay,
  alcoholWeek,
  alcoholPeriod,
}: Pick<
  DrinksSectionProps,
  "alcoholDay" | "alcoholWeek" | "alcoholPeriod"
>): ReactElement {
  const wording = useWording();
  const line = alcoholLine(
    alcoholDay,
    alcoholWeek,
    alcoholPeriod ?? currentPeriod(wording),
    wording,
  );
  return (
    <p className={styles["alcoholLine"]} aria-live="polite">
      <span>
        {line.dayLabel}{" "}
        <strong className={styles["alcoholDrinks"]}>{line.dayDrinks}</strong>
        {` · ${line.dayEnergy}`}
      </span>
      <span>{line.week}</span>
    </p>
  );
}

export function DrinksSection({
  date,
  lines,
  times,
  errors,
  alcoholDay,
  alcoholWeek,
  alcoholPeriod,
  editsLastDrink = false,
  now = currentTime,
  onChange,
}: DrinksSectionProps): ReactElement {
  const wording = useWording();
  const sectionError = errors[fieldKeys.drinks];
  const tileProps = { date, lines, times, errors, now, onChange };
  return (
    <PanelSection
      marker="drinks"
      title={wording.messages.entry.drinks.title}
      summary={drinksSummary(lines, wording)}
      anchor="drinks"
      {...(sectionError === undefined ? {} : { error: sectionError })}
    >
      {drinkGroups.map((group) => (
        <DrinkGroupTiles
          key={group.name}
          group={group}
          editsLastDrink={editsLastDrink}
          {...tileProps}
        />
      ))}
      <AlcoholSummaryLine
        alcoholDay={alcoholDay}
        alcoholWeek={alcoholWeek}
        {...(alcoholPeriod === undefined ? {} : { alcoholPeriod })}
      />
    </PanelSection>
  );
}
