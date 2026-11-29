import {
  PLAN_CATEGORIES,
  PLAN_LINK_KIND_BY_CATEGORY,
  PLAN_NAME_MAX_LENGTH,
  type CalendarDateText,
  type Plan,
  type PlanCategory,
  type PlanGoalPeriod,
  type PlanGoalUnit,
  type PlanIntervalUnit,
} from "@lifeos/contracts";
import { useState, type ReactElement } from "react";
import {
  toLocalDate,
  useBookShelf,
  useGymRoutines,
  usePlanActions,
  usePlanPresets,
  useSeriesLibrary,
} from "../../data";
import {
  PLAN_CATEGORY_LABELS,
  PLAN_WEEKDAY_INITIALS,
  PLAN_WEEKDAY_NAMES,
  formatPlanRuleWithNext,
} from "../../style";
import {
  Button,
  DateField,
  InlineConfirm,
  SegmentedControl,
  SelectField,
  SidePanel,
  TextField,
} from "../../ui";
import {
  draftOfPlan,
  draftOfPreset,
  emptyDraft,
  firstOccurrenceOf,
  goalUnitsOf,
  hasDistance,
  isAmountText,
  isCountText,
  rhythmOf,
  sentNewPlan,
  sentPlan,
  shapesOf,
  startsLater,
  withCategory,
  withWeekdayToggled,
  type PlanDraft,
  type ShapeKind,
} from "./plan-draft";
import styles from "./plans.module.css";

export interface PlanPanelProps {
  plan: Plan | null;
  today: CalendarDateText;
  onClose: () => void;
}

export const PLAN_NOT_SAVED = "The plan couldn't be saved.";
export const PLAN_NOT_DELETED = "The plan couldn't be deleted.";
export const DELETE_QUESTION =
  "Delete this plan? It leaves the list and the calendar. Its history stays in the statistics and in Health, and it can be restored from Archived.";

const NO_LINK = "none";

const SHAPE_LABELS: Readonly<Record<ShapeKind, string>> = {
  weekdays: "Weekdays",
  interval: "Every…",
  monthly: "Monthly",
  goal: "Period goal",
};

const UNIT_LABELS: Readonly<Record<PlanGoalUnit, string>> = {
  pages: "pages",
  episodes: "episodes",
  books: "books",
  runs: "runs",
  kilometres: "km",
};

const LINK_LABELS = {
  routine: "Routine",
  series: "Series",
  book: "Book",
} as const;

const INTERVAL_UNITS: readonly { value: PlanIntervalUnit; label: string }[] = [
  { value: "days", label: "days" },
  { value: "weeks", label: "weeks" },
];

const PERIODS: readonly { value: PlanGoalPeriod; label: string }[] = [
  { value: "week", label: "a week" },
  { value: "month", label: "a month" },
];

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
        label: kind === "routine" ? "No routine" : `Every ${kind}`,
      },
      ...named.map(({ id, name }) => ({ value: String(id), label: name })),
    ],
  };
}

function ruleSentence(
  draft: PlanDraft,
  plan: Plan | null,
  today: CalendarDateText,
): string {
  const rhythm = rhythmOf(draft);
  if (!rhythm.ok) {
    return rhythm.reason;
  }
  const first =
    plan?.next != null &&
    JSON.stringify(plan.rhythm) === JSON.stringify(rhythm.rhythm)
      ? plan.next.plannedOn
      : firstOccurrenceOf(draft, today);
  return formatPlanRuleWithNext(
    rhythm.rhythm,
    first === null ? null : toLocalDate(first),
  );
}

interface FieldsProps {
  draft: PlanDraft;
  today: CalendarDateText;
  isNew: boolean;
  onChange: (change: (draft: PlanDraft) => PlanDraft) => void;
}

function WeekdayFields({ draft, onChange }: FieldsProps): ReactElement {
  return (
    <>
      <div className={styles["weekdays"]} role="group" aria-label="Weekdays">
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
        <TextField
          label="From"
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
      </div>
    </>
  );
}

function ToleranceField({ draft, onChange }: FieldsProps): ReactElement {
  return (
    <TextField
      label="Give or take"
      width="md"
      inputMode="numeric"
      suffix="days"
      value={draft.toleranceDays}
      onChange={(toleranceDays) => {
        if (isCountText(toleranceDays)) {
          onChange((current) => ({ ...current, toleranceDays }));
        }
      }}
    />
  );
}

function IntervalFields(props: FieldsProps): ReactElement {
  const { draft, today, isNew, onChange } = props;
  return (
    <>
      <div className={styles["fieldRow"]}>
        <TextField
          label="Every"
          width="md"
          inputMode="numeric"
          value={draft.every}
          onChange={(every) => {
            if (isCountText(every)) {
              onChange((current) => ({ ...current, every }));
            }
          }}
        />
        <SegmentedControl
          label="Unit"
          options={INTERVAL_UNITS}
          value={draft.unit}
          onChange={(unit) => {
            onChange((current) => ({ ...current, unit }));
          }}
        />
        <ToleranceField {...props} />
      </div>
      {isNew && startsLater(draft) && (
        <div className={styles["labelled"]}>
          <span className={styles["fieldLabel"]} aria-hidden="true">
            First time on
          </span>
          <DateField
            label="First time on"
            value={draft.startsOn}
            min={today}
            onChange={(startsOn) => {
              onChange((current) => ({ ...current, startsOn }));
            }}
          />
        </div>
      )}
    </>
  );
}

function MonthlyFields(props: FieldsProps): ReactElement {
  const { draft, onChange } = props;
  return (
    <div className={styles["fieldRow"]}>
      <TextField
        label="Day of the month"
        width="md"
        inputMode="numeric"
        value={draft.dayOfMonth}
        onChange={(dayOfMonth) => {
          if (isCountText(dayOfMonth)) {
            onChange((current) => ({ ...current, dayOfMonth }));
          }
        }}
      />
      <ToleranceField {...props} />
    </div>
  );
}

function GoalFields({ draft, onChange }: FieldsProps): ReactElement {
  const units = goalUnitsOf(draft.category);
  return (
    <div className={styles["fieldRow"]}>
      <TextField
        label="Amount"
        width="md"
        inputMode="decimal"
        value={draft.amount}
        {...(units.length === 1 ? { suffix: UNIT_LABELS[draft.goalUnit] } : {})}
        onChange={(amount) => {
          if (isAmountText(amount)) {
            onChange((current) => ({ ...current, amount }));
          }
        }}
      />
      {units.length > 1 && (
        <SegmentedControl
          label="Counted in"
          options={units.map((unit) => ({
            value: unit,
            label: UNIT_LABELS[unit],
          }))}
          value={draft.goalUnit}
          onChange={(goalUnit) => {
            onChange((current) => ({ ...current, goalUnit }));
          }}
        />
      )}
      <SegmentedControl
        label="Period"
        options={PERIODS}
        value={draft.period}
        onChange={(period) => {
          onChange((current) => ({ ...current, period }));
        }}
      />
    </div>
  );
}

function ShapeFields(props: FieldsProps): ReactElement {
  switch (props.draft.kind) {
    case "weekdays":
      return <WeekdayFields {...props} />;
    case "interval":
      return <IntervalFields {...props} />;
    case "monthly":
      return <MonthlyFields {...props} />;
    case "goal":
      return <GoalFields {...props} />;
  }
}

export function PlanPanel({
  plan,
  today,
  onClose,
}: PlanPanelProps): ReactElement {
  const actions = usePlanActions();
  const presets = usePlanPresets();
  const [draft, setDraft] = useState<PlanDraft>(() =>
    plan === null ? emptyDraft("home", today) : draftOfPlan(plan, today),
  );
  const [tried, setTried] = useState(false);
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<string>();
  const links = useLinkChoices(draft.category);
  const isNew = plan === null;
  const title = isNew ? "New plan" : "Edit plan";
  const sent = sentPlan(draft);
  const shapes = shapesOf(draft.category);
  const change = (edit: (current: PlanDraft) => PlanDraft): void => {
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
      closeLabel="Close the plan panel"
      onClose={onClose}
      header={<h2 className={styles["panelTitle"]}>{title}</h2>}
      footer={
        <>
          <span className={styles["footnote"]} role="status">
            {tried && !sent.ok ? sent.reason : ""}
          </span>
          {plan !== null && (
            <InlineConfirm
              action="Delete plan"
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
        {isNew && (
          <section className={styles["panelSection"]}>
            <h3 className={styles["fieldLabel"]}>Start from a home task</h3>
            <div className={styles["presets"]}>
              {(presets.data?.presets ?? []).map((preset) => (
                <Button
                  key={preset.key}
                  onClick={() => {
                    setDraft(draftOfPreset(preset, today));
                  }}
                >
                  {preset.name}
                </Button>
              ))}
            </div>
          </section>
        )}
        {isNew && (
          <section className={styles["panelSection"]}>
            <h3 className={styles["fieldLabel"]}>Category</h3>
            <SegmentedControl
              label="Category"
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
        <TextField
          label="Name"
          value={draft.name}
          maxLength={PLAN_NAME_MAX_LENGTH}
          placeholder={isNew ? "Vacuum" : ""}
          onChange={(name) => {
            change((current) => ({ ...current, name }));
          }}
        />
        <section className={styles["panelSection"]}>
          <h3 className={styles["fieldLabel"]}>Rhythm</h3>
          {shapes.length > 1 && (
            <SegmentedControl
              label="Rhythm"
              stretch
              options={shapes.map((kind) => ({
                value: kind,
                label: SHAPE_LABELS[kind],
              }))}
              value={draft.kind}
              onChange={(kind) => {
                change((current) => ({ ...current, kind }));
              }}
            />
          )}
          <ShapeFields
            draft={draft}
            today={today}
            isNew={isNew}
            onChange={change}
          />
          <p className={styles["rule"]} aria-live="polite">
            {ruleSentence(draft, plan, today)}
          </p>
        </section>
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
        {plan !== null && plan.status !== "archived" && (
          <section className={styles["panelSection"]}>
            <h3 className={styles["fieldLabel"]}>
              {plan.status === "paused" ? "Paused" : "Pause"}
            </h3>
            <p className={styles["note"]}>
              {plan.status === "paused"
                ? "Nothing is planned and nothing is missed while a plan is paused."
                : "A paused plan plans nothing and misses nothing until you resume it."}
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
                {plan.status === "paused" ? "Resume plan" : "Pause plan"}
              </Button>
            </div>
          </section>
        )}
      </div>
    </SidePanel>
  );
}
