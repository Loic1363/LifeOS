import type { AutomaticSource, Calendar } from "@lifeos/contracts";
import { useState, type KeyboardEvent, type ReactElement } from "react";
import {
  fieldIssuesOf,
  isValidationError,
  type CalendarActions,
} from "../../data";
import {
  Button,
  ColorSwatches,
  PanelSection,
  SidePanel,
  StatusNote,
  Switch,
  TextField,
} from "../../ui";
import { CALENDAR_COLOR_OPTIONS } from "./calendar-colors";
import {
  calendarFormErrors,
  canDelete,
  deletionQuestion,
  formOfCalendar,
  isCalendarName,
  sourcesSummary,
  toCalendarFormErrors,
  toCalendarInput,
  type CalendarForm,
  type CalendarFormErrors,
} from "./calendar-form";
import styles from "./calendar-panels.module.css";

export interface CalendarPanelProps {
  calendar: Calendar | null;
  sources: readonly AutomaticSource[];
  actions: CalendarActions;
  onClose: () => void;
}

const COULD_NOT_SAVE = "Couldn't save the calendar";
const COULD_NOT_DELETE = "Couldn't delete the calendar";

export function CalendarPanel({
  calendar,
  sources,
  actions,
  onClose,
}: CalendarPanelProps): ReactElement {
  const [form, setForm] = useState<CalendarForm>(() =>
    formOfCalendar(calendar),
  );
  const [refused, setRefused] = useState<CalendarFormErrors>({});
  const [attempted, setAttempted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  const errors = {
    ...refused,
    ...(attempted ? calendarFormErrors(form) : {}),
  };
  const title = calendar === null ? "New calendar" : "Edit calendar";
  const colorName =
    CALENDAR_COLOR_OPTIONS.find((option) => option.value === form.color)
      ?.label ?? "";

  const change = (changed: Partial<CalendarForm>): void => {
    setForm((current) => ({ ...current, ...changed }));
    setRefused({});
    setFailure(null);
  };

  const save = async (): Promise<void> => {
    setAttempted(true);
    if (calendarFormErrors(form).name !== undefined || busy) {
      return;
    }
    setBusy(true);
    try {
      await actions.saveCalendar(
        calendar?.id ?? null,
        toCalendarInput(form, calendar),
      );
      onClose();
    } catch (error) {
      setBusy(false);
      if (isValidationError(error)) {
        setRefused(toCalendarFormErrors(fieldIssuesOf(error)));
      } else {
        setFailure(COULD_NOT_SAVE);
      }
    }
  };

  const remove = async (): Promise<void> => {
    if (!canDelete(calendar) || busy) {
      return;
    }
    setBusy(true);
    try {
      await actions.removeCalendar(calendar.id);
      onClose();
    } catch {
      setBusy(false);
      setConfirming(false);
      setFailure(COULD_NOT_DELETE);
    }
  };

  const saveOnEnter = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.key === "Enter") {
      event.preventDefault();
      void save();
    }
  };

  return (
    <SidePanel
      open
      label={title}
      closeLabel="Close the calendar panel"
      onClose={onClose}
      header={
        <>
          <h2 className={styles["title"]}>{title}</h2>
          {failure !== null && (
            <span className={styles["status"]}>
              <StatusNote tone="error" text={failure} indicator="dot" />
            </span>
          )}
        </>
      }
      footer={
        confirming && canDelete(calendar) ? (
          <>
            <span className={styles["question"]} role="alert">
              {deletionQuestion(calendar)}
            </span>
            <span className={styles["actions"]}>
              <Button
                onClick={() => {
                  setConfirming(false);
                }}
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                disabled={busy}
                onClick={() => {
                  void remove();
                }}
              >
                Delete
              </Button>
            </span>
          </>
        ) : (
          <>
            <span className={styles["actions"]} />
            <span className={styles["actions"]}>
              <Button onClick={onClose}>Cancel</Button>
              <Button
                variant="primary"
                disabled={busy}
                onClick={() => {
                  void save();
                }}
              >
                Save
              </Button>
            </span>
          </>
        )
      }
    >
      <div className={styles["cards"]}>
        {errors.form !== undefined && (
          <p className={styles["formError"]} role="alert">
            {errors.form}
          </p>
        )}
        <PanelSection marker={form.color} title="Name">
          <div onKeyDown={saveOnEnter}>
            <TextField
              label="Calendar name"
              labelHidden
              value={form.name}
              scale="roomy"
              placeholder="Family, Sports club…"
              autoFocus
              {...(errors.name === undefined ? {} : { error: errors.name })}
              onChange={(name) => {
                if (isCalendarName(name)) {
                  change({ name });
                }
              }}
            />
          </div>
        </PanelSection>
        <PanelSection marker={form.color} title="Colour" summary={colorName}>
          <ColorSwatches
            label="Calendar colour"
            options={CALENDAR_COLOR_OPTIONS}
            value={form.color}
            onChange={(color) => {
              change({ color });
            }}
          />
        </PanelSection>
        {sources.length > 0 && (
          <PanelSection
            marker={form.color}
            title="Shows"
            summary={sourcesSummary(form.sources, sources)}
          >
            <div className={styles["switches"]}>
              {sources.map((source) => (
                <Switch
                  key={source.key}
                  label={source.name}
                  marker={source.color}
                  checked={form.sources[source.key]}
                  onChange={(included) => {
                    change({
                      sources: { ...form.sources, [source.key]: included },
                    });
                  }}
                />
              ))}
            </div>
          </PanelSection>
        )}
        {canDelete(calendar) && (
          <div className={styles["removal"]}>
            <Button
              variant="danger"
              disabled={confirming}
              onClick={() => {
                setConfirming(true);
              }}
            >
              Delete calendar
            </Button>
          </div>
        )}
      </div>
    </SidePanel>
  );
}
