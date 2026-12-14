import {
  PLAN_CATEGORIES,
  PLAN_LINK_KIND_BY_CATEGORY,
  PLAN_NAME_MAX_LENGTH,
  type CalendarDateText,
  type Plan,
  type PlanCategory,
  type PlanGoalUnit,
  type PlanPreviewResponse,
} from "@lifeos/contracts";
import { useState, type ReactElement } from "react";
import {
  toLocalDate,
  useBookShelf,
  useGymRoutines,
  usePlanActions,
  usePlanPresets,
  usePlanPreview,
  useSeriesLibrary,
} from "../../data";
import {
  PLAN_CATEGORY_LABELS,
  PLAN_WEEKDAY_INITIALS,
  PLAN_WEEKDAY_NAMES,
  formatCalendarRange,
  formatLongDate,
  formatPlanAmount,
  formatPlanPeriod,
  formatPlanUnit,
  formatRoutineSentence,
} from "../../style";
import {
  Button,
  InlineConfirm,
  LinkButton,
  SegmentedControl,
  SelectField,
  SidePanel,
  TextField,
} from "../../ui";
import {
  draftOfPlan,
  draftOfPreset,
  emptyDraft,
  fixedWeekChoices,
  hasDistance,
  isAmountText,
  isCountText,
  isEveryDay,
  periodWeekChoices,
  previewInputOf,
  reasonShown,
  removesLastWeekday,
  rhythmOf,
  sentNewPlan,
  sentPlan,
  unitsOf,
  withCategory,
  withEveryDay,
  withWeekdayToggled,
  type PlanDraft,
  type RoutineKind,
} from "./plan-draft";
import styles from "./plans.module.css";

export interface PlanPanelProps {
  plan: Plan | null;
  today: CalendarDateText;
  weekday?: number;
  onClose: () => void;
}

export const PLAN_NOT_SAVED = "The routine couldn't be saved.";
export const PLAN_NOT_DELETED = "The routine couldn't be changed.";
export const DELETE_QUESTION =
  "Delete this routine? It leaves the list, and its occurrences leave the calendar. What it already counted stays in the statistics and in Health, and it can be restored from Archived.";
export const NEXT_DATES = "Next dates";
export const NEXT_PERIODS = "Next periods";
export const NO_DATE_LEFT = "No date left before the last day.";
export const EVERY_DAY = "Every day";
export const NO_DAY = "No day";
export const OPTIONAL_FIELDS =
  "The time and the last day are optional. Without a last day the routine goes on until you pause or delete it.";

const NO_LINK = "none";
const MONTH_CHOICE = "month";

const KIND_LABELS: Readonly<Record<RoutineKind, string>> = {
  weekdays: "On fixed days",
  frequency: "A number of times",
};

const LINK_LABELS = {
  routine: "Gym routine",
  series: "Series",
  book: "Book",
} as const;

interface LinkChoices {
  readonly label: string;
  readonly options: readonly { value: string; label: string }[];
}

function useLinkChoices(category: PlanCategory): LinkChoices | null {
  const routines = useGymRoutines();
  const series = useSeriesLibrary();
  const books = useBookShelf();
  const kind = PLAN_LINK_KIND_BY_CATEGORY[category];
  if (kind === null) {
    return null;
  }
  const named =
    kind === "routine"
      ? (routines.data?.routines ?? []).map(({ id, name }) => ({ id, name }))
      : kind === "series"
        ? (series.data?.series ?? []).map(({ id, name }) => ({ id, name }))
        : (books.data?.books ?? []).map(({ id, title }) => ({
            id,
            name: title,
          }));
  return {
    label: LINK_LABELS[kind],
    options: [
      {
        value: NO_LINK,
        label: kind === "routine" ? "No gym routine" : `Every ${kind}`,
      },
      ...named.map(({ id, name }) => ({ value: String(id), label: name })),
    ],
  };
}

function sentenceOf(
  draft: PlanDraft,
  today: CalendarDateText,
  dayAsked: boolean,
): string {
  const rhythm = rhythmOf(draft, today);
  return rhythm.ok
    ? formatRoutineSentence(draft.name, rhythm.rhythm)
    : reasonShown(rhythm.reason, dayAsked);
}

function unitLabel(unit: PlanGoalUnit, draft: PlanDraft): string {
  const amount = Number(draft.amount.replace(",", "."));
  return formatPlanUnit(Number.isNaN(amount) ? 0 : amount, unit);
}

interface FieldsProps {
  draft: PlanDraft;
  onChange: (change: (draft: PlanDraft) => PlanDraft) => void;
}

function FixedDaysFields({ draft, onChange }: FieldsProps): ReactElement {
  return (
    <>
      <div className={styles["weekdays"]} role="group" aria-label="Days">
        {PLAN_WEEKDAY_NAMES.map((name, index) => (
          <button
            key={name}
            type="button"
            className={styles["weekday"]}
            aria-pressed={draft.weekdays.includes(index + 1)}
            aria-label={name}
            onClick={() => {
              onChange((current) => withWeekdayToggled(current, index + 1));
            }}
          >
            {PLAN_WEEKDAY_INITIALS[index]}
          </button>
        ))}
      </div>
      <div className={styles["fieldRow"]}>
        <LinkButton
          onClick={() => {
            onChange(withEveryDay);
          }}
        >
          {isEveryDay(draft) ? NO_DAY : EVERY_DAY}
        </LinkButton>
      </div>
      <div className={styles["fieldRow"]}>
        <SelectField
          label="Repeats"
          value={String(draft.fixedEveryWeeks)}
          groups={[
            {
              label: "Repeats",
              options: fixedWeekChoices().map((weeks) => ({
                value: String(weeks),
                label:
                  weeks === 1 ? "Every week" : `Every ${String(weeks)} weeks`,
              })),
            },
          ]}
          onChange={(value) => {
            onChange((current) => ({
              ...current,
              fixedEveryWeeks: Number(value),
            }));
          }}
        />
      </div>
      <div className={styles["fieldRow"]}>
        <TextField
          label="At"
          type="time"
          width="md"
          value={draft.startTime}
          onChange={(startTime) => {
            onChange((current) => ({ ...current, startTime }));
          }}
        />
        <TextField
          label="To"
          type="time"
          width="md"
          value={draft.endTime}
          onChange={(endTime) => {
            onChange((current) => ({ ...current, endTime }));
          }}
        />
        <TextField
          label="Last day"
          type="date"
          width="date"
          value={draft.endsOn}
          onChange={(endsOn) => {
            onChange((current) => ({ ...current, endsOn }));
          }}
        />
      </div>
      <p className={styles["note"]}>{OPTIONAL_FIELDS}</p>
    </>
  );
}

function FrequencyFields({ draft, onChange }: FieldsProps): ReactElement {
  const units = unitsOf(draft.category);
  const whole = draft.goalUnit !== "kilometres";
  return (
    <div className={styles["fieldRow"]}>
      <TextField
        label="How many"
        width="md"
        inputMode={whole ? "numeric" : "decimal"}
        value={draft.amount}
        {...(units.length === 1
          ? { suffix: unitLabel(draft.goalUnit, draft) }
          : {})}
        onChange={(amount) => {
          if (whole ? isCountText(amount) : isAmountText(amount)) {
            onChange((current) => ({ ...current, amount }));
          }
        }}
      />
      {units.length > 1 && (
        <SegmentedControl
          label="Counted in"
          options={units.map((unit) => ({
            value: unit,
            label: unitLabel(unit, draft),
          }))}
          value={draft.goalUnit}
          onChange={(goalUnit) => {
            onChange((current) => ({ ...current, goalUnit }));
          }}
        />
      )}
      <SelectField
        label="Period"
        value={
          draft.period === "month" ? MONTH_CHOICE : String(draft.periodWeeks)
        }
        groups={[
          {
            label: "Period",
            options: [
              ...periodWeekChoices().map((weeks) => ({
                value: String(weeks),
                label: formatPlanPeriod("week", weeks),
              })),
              { value: MONTH_CHOICE, label: formatPlanPeriod("month", 1) },
            ],
          },
        ]}
        onChange={(value) => {
          onChange((current) =>
            value === MONTH_CHOICE
              ? { ...current, period: "month" }
              : { ...current, period: "week", periodWeeks: Number(value) },
          );
        }}
      />
    </div>
  );
}

interface NextDatesProps {
  draft: PlanDraft;
  preview: PlanPreviewResponse | undefined;
}

function NextDates({ draft, preview }: NextDatesProps): ReactElement | null {
  if (preview === undefined) {
    return null;
  }
  const fixed = draft.kind === "weekdays";
  const lines = fixed
    ? preview.dates.map((date) => ({
        key: date,
        text: formatLongDate(toLocalDate(date)),
      }))
    : preview.periods.map((period) => ({
        key: period.from,
        text: `${formatCalendarRange(toLocalDate(period.from), toLocalDate(period.to))}: ${formatPlanAmount(period.amount, draft.goalUnit)}`,
      }));
  const title = fixed ? NEXT_DATES : NEXT_PERIODS;
  return (
    <section className={styles["panelSection"]} aria-label={title}>
      <h3 className={styles["fieldLabel"]}>{title}</h3>
      {lines.length === 0 ? (
        <p className={styles["note"]}>{NO_DATE_LEFT}</p>
      ) : (
        <ol className={styles["nextDates"]}>
          {lines.map((line) => (
            <li key={line.key}>{line.text}</li>
          ))}
        </ol>
      )}
    </section>
  );
}

export function PlanPanel({
  plan,
  today,
  weekday,
  onClose,
}: PlanPanelProps): ReactElement {
  const actions = usePlanActions();
  const presets = usePlanPresets();
  const [draft, setDraft] = useState<PlanDraft>(() =>
    plan === null ? emptyDraft("home", weekday ?? null) : draftOfPlan(plan),
  );
  const [tried, setTried] = useState(false);
  const [lastDayRemoved, setLastDayRemoved] = useState(false);
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<string>();
  const links = useLinkChoices(draft.category);
  const preview = usePlanPreview(
    previewInputOf(draft, today, plan?.id ?? null),
  );
  const isNew = plan === null;
  const title = isNew ? "New routine" : "Edit routine";
  const sent = sentPlan(draft, today);
  const change = (edit: (current: PlanDraft) => PlanDraft): void => {
    if (removesLastWeekday(draft, edit(draft))) {
      setLastDayRemoved(true);
    }
    setDraft(edit);
  };

  const save = async (): Promise<void> => {
    setTried(true);
    const fresh = sentNewPlan(draft, today);
    if (!sent.ok || !fresh.ok) {
      return;
    }
    setPending(true);
    setFailure(undefined);
    try {
      await (plan === null
        ? actions.add(fresh.plan)
        : actions.update(plan.id, sent.plan));
      onClose();
    } catch {
      setFailure(PLAN_NOT_SAVED);
    } finally {
      setPending(false);
    }
  };

  const setStatus = async (
    planId: number,
    status: "active" | "paused" | "archived",
  ): Promise<void> => {
    setPending(true);
    setFailure(undefined);
    try {
      await actions.setStatus(planId, status);
      onClose();
    } catch {
      setFailure(PLAN_NOT_DELETED);
    } finally {
      setPending(false);
    }
  };

  return (
    <SidePanel
      open
      label={title}
      closeLabel="Close the routine panel"
      onClose={onClose}
      header={<h2 className={styles["panelTitle"]}>{title}</h2>}
      footer={
        <>
          <span className={styles["footnote"]} role="status">
            {tried && !sent.ok ? sent.reason : ""}
          </span>
          {plan !== null && (
            <InlineConfirm
              action="Delete routine"
              question={DELETE_QUESTION}
              confirm="Delete"
              onConfirm={() => {
                void setStatus(plan.id, "archived");
              }}
            />
          )}
          <Button onClick={onClose}>Cancel</Button>
          <Button
            variant="primary"
            disabled={pending}
            onClick={() => {
              void save();
            }}
          >
            Save
          </Button>
        </>
      }
    >
      <div className={styles["panelBody"]}>
        {failure !== undefined && (
          <p className={styles["failure"]} role="alert">
            {failure}
          </p>
        )}
        <p className={styles["rule"]} aria-live="polite" data-testid="sentence">
          {sentenceOf(draft, today, tried || lastDayRemoved)}
        </p>
        <TextField
          label="Name"
          value={draft.name}
          maxLength={PLAN_NAME_MAX_LENGTH}
          placeholder={isNew ? "Stretching" : ""}
          onChange={(name) => {
            change((current) => ({ ...current, name }));
          }}
        />
        <section className={styles["panelSection"]}>
          <h3 className={styles["fieldLabel"]}>When</h3>
          <SegmentedControl
            label="When"
            stretch
            options={[
              { value: "weekdays", label: KIND_LABELS.weekdays },
              { value: "frequency", label: KIND_LABELS.frequency },
            ]}
            value={draft.kind}
            onChange={(kind) => {
              change((current) => ({ ...current, kind }));
            }}
          />
          {draft.kind === "weekdays" ? (
            <FixedDaysFields draft={draft} onChange={change} />
          ) : (
            <FrequencyFields draft={draft} onChange={change} />
          )}
        </section>
        <NextDates draft={draft} preview={preview.data} />
        {isNew && (
          <section className={styles["panelSection"]}>
            <h3 className={styles["fieldLabel"]}>Counts as</h3>
            <SegmentedControl
              label="Counts as"
              stretch
              options={PLAN_CATEGORIES.map((category) => ({
                value: category,
                label: PLAN_CATEGORY_LABELS[category],
              }))}
              value={draft.category}
              onChange={(category) => {
                change((current) => withCategory(current, category));
              }}
            />
          </section>
        )}
        {hasDistance(draft) && (
          <TextField
            label="Distance, at least"
            width="md"
            inputMode="decimal"
            suffix="km"
            value={draft.targetKm}
            hint="Leave empty to count any run"
            onChange={(targetKm) => {
              if (isAmountText(targetKm)) {
                change((current) => ({ ...current, targetKm }));
              }
            }}
          />
        )}
        {links !== null && (
          <section className={styles["panelSection"]}>
            <h3 className={styles["fieldLabel"]}>{links.label}</h3>
            <SelectField
              label={links.label}
              value={draft.linkId === null ? NO_LINK : String(draft.linkId)}
              groups={[{ label: links.label, options: links.options }]}
              onChange={(value) => {
                change((current) => ({
                  ...current,
                  linkId: value === NO_LINK ? null : Number(value),
                }));
              }}
            />
          </section>
        )}
        {isNew && (
          <section className={styles["panelSection"]}>
            <h3 className={styles["fieldLabel"]}>Or start from a home task</h3>
            <div className={styles["presets"]}>
              {(presets.data?.presets ?? []).map((preset) => (
                <Button
                  key={preset.key}
                  onClick={() => {
                    setDraft(draftOfPreset(preset));
                  }}
                >
                  {preset.name}
                </Button>
              ))}
            </div>
          </section>
        )}
        {plan !== null && plan.status !== "archived" && (
          <section className={styles["panelSection"]}>
            <h3 className={styles["fieldLabel"]}>
              {plan.status === "paused" ? "Paused" : "Pause"}
            </h3>
            <p className={styles["note"]}>
              {plan.status === "paused"
                ? "Nothing is planned and nothing is missed while a routine is paused."
                : "A paused routine plans nothing and misses nothing until you resume it. Past occurrences keep their state."}
            </p>
            <div className={styles["presets"]}>
              <Button
                disabled={pending}
                onClick={() => {
                  void setStatus(
                    plan.id,
                    plan.status === "paused" ? "active" : "paused",
                  );
                }}
              >
                {plan.status === "paused" ? "Resume routine" : "Pause routine"}
              </Button>
            </div>
          </section>
        )}
      </div>
    </SidePanel>
  );
}
