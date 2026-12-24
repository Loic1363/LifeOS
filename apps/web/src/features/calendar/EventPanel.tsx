import {
  EVENT_NOTES_MAX_LENGTH,
  EVENT_TITLE_MAX_LENGTH,
  type Calendar,
} from "@lifeos/contracts";
import { useRef, useState, type KeyboardEvent, type ReactElement } from "react";
import {
  fieldIssuesOf,
  isValidationError,
  useCalendarEvent,
  type CalendarActions,
} from "../../data";
import {
  AreaMarker,
  Button,
  PanelSection,
  SegmentedControl,
  SidePanel,
  StatusNote,
  Switch,
  TextArea,
  TextField,
  TimeField,
} from "../../ui";
import styles from "./calendar-panels.module.css";
import {
  DAY_OFF_LABEL,
  REPEAT_OPTIONS,
  draftErrors,
  draftOfEvent,
  isIntervalText,
  periodName,
  repeatSummary,
  sameDraft,
  toEventErrors,
  toEventInput,
  whenSummary,
  withAllDay,
  withStart,
  type EventDraft,
  type EventErrors,
  type EventField,
} from "./event-draft";

export type EventPanelTarget =
  | { readonly kind: "new"; readonly draft: EventDraft }
  | { readonly kind: "edit"; readonly eventId: number };

export interface EventPanelProps {
  target: EventPanelTarget;
  calendars: readonly Calendar[];
  actions: CalendarActions;
  onClose: () => void;
}

type Confirmation = "delete" | "discard" | null;

const TIMING_OPTIONS = [
  { value: "timed", label: "Timed" },
  { value: "allDay", label: "All day" },
] as const;

const COULD_NOT_SAVE = "Couldn't save the event";

function timeValue(time: string): string | null {
  return time === "" ? null : time;
}

const COULD_NOT_DELETE = "Couldn't delete the event";

interface EventFormProps {
  eventId: number | null;
  initial: EventDraft;
  calendars: readonly Calendar[];
  actions: CalendarActions;
  onClose: () => void;
}

function EventForm({
  eventId,
  initial,
  calendars,
  actions,
  onClose,
}: EventFormProps): ReactElement {
  const [draft, setDraft] = useState(initial);
  const latest = useRef(initial);
  const [refused, setRefused] = useState<EventErrors>({});
  const [attempted, setAttempted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<Confirmation>(null);

  const errors: EventErrors = {
    ...refused,
    ...(attempted ? draftErrors(draft) : {}),
  };
  const calendar = calendars.find(
    (candidate) => candidate.id === draft.calendarId,
  );
  const tone = calendar?.color ?? "neutral";
  const recurring = initial.repeat !== "never";
  const title = eventId === null ? "New event" : "Edit event";

  const change = (next: EventDraft): void => {
    latest.current = next;
    setDraft(next);
    setRefused({});
    setFailure(null);
    setConfirmation(null);
  };

  const set = (changed: Partial<EventDraft>): void => {
    change({ ...latest.current, ...changed });
  };

  const errorOf = (field: EventField): { error?: string } => {
    const error = errors[field];
    return error === undefined ? {} : { error };
  };

  const save = async (): Promise<void> => {
    const current = latest.current;
    setAttempted(true);
    if (Object.keys(draftErrors(current)).length > 0 || busy) {
      return;
    }
    setBusy(true);
    try {
      await actions.saveEvent(eventId, toEventInput(current));
      onClose();
    } catch (error) {
      setBusy(false);
      if (isValidationError(error)) {
        setRefused(toEventErrors(fieldIssuesOf(error)));
      } else {
        setFailure(COULD_NOT_SAVE);
      }
    }
  };

  const remove = async (): Promise<void> => {
    if (eventId === null || busy) {
      return;
    }
    setBusy(true);
    try {
      await actions.removeEvent(eventId);
      onClose();
    } catch {
      setBusy(false);
      setConfirmation(null);
      setFailure(COULD_NOT_DELETE);
    }
  };

  const requestClose = (): void => {
    if (sameDraft(draft, initial) || confirmation === "discard") {
      onClose();
    } else {
      setConfirmation("discard");
    }
  };

  const saveWithModifier = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      void save();
    }
  };

  const saveOnEnter = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.key === "Enter" && !event.ctrlKey && !event.metaKey) {
      event.preventDefault();
      void save();
    }
  };

  const footer =
    confirmation === "delete" ? (
      <>
        <span className={styles["question"]} role="alert">
          {recurring ? "Delete the whole series?" : "Delete this event?"}
        </span>
        <span className={styles["actions"]}>
          <Button
            onClick={() => {
              setConfirmation(null);
            }}
          >
            Keep
          </Button>
          <Button
            variant="danger"
            disabled={busy}
            onClick={() => {
              void remove();
            }}
          >
            {recurring ? "Delete series" : "Delete event"}
          </Button>
        </span>
      </>
    ) : confirmation === "discard" ? (
      <>
        <span className={styles["question"]} role="alert">
          Discard changes?
        </span>
        <span className={styles["actions"]}>
          <Button
            onClick={() => {
              setConfirmation(null);
            }}
          >
            Keep editing
          </Button>
          <Button variant="danger" onClick={onClose}>
            Discard
          </Button>
        </span>
      </>
    ) : (
      <>
        <span className={styles["actions"]}>
          {eventId !== null && (
            <Button
              variant="danger"
              onClick={() => {
                setConfirmation("delete");
              }}
            >
              Delete
            </Button>
          )}
        </span>
        <span className={styles["actions"]}>
          <Button onClick={requestClose}>Cancel</Button>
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
    );

  return (
    <SidePanel
      open
      label={title}
      closeLabel="Close the event panel"
      onClose={requestClose}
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
      footer={footer}
    >
      <div className={styles["cards"]} onKeyDown={saveWithModifier}>
        {errors.form !== undefined && (
          <p className={styles["formError"]} role="alert">
            {errors.form}
          </p>
        )}
        <PanelSection marker={tone} title="Event">
          <div onKeyDown={saveOnEnter}>
            <TextField
              label="Title"
              labelHidden
              value={draft.title}
              scale="roomy"
              placeholder="Add a title"
              maxLength={EVENT_TITLE_MAX_LENGTH}
              autoFocus
              {...errorOf("title")}
              onChange={(text) => {
                set({ title: text });
              }}
            />
          </div>
        </PanelSection>
        <PanelSection
          marker={tone}
          title="Calendar"
          summary={calendar?.name ?? ""}
          {...errorOf("calendarId")}
        >
          <div
            className={styles["chips"]}
            role="radiogroup"
            aria-label="Event calendar"
          >
            {calendars.map((candidate) => (
              <button
                key={candidate.id}
                type="button"
                role="radio"
                className={styles["chip"]}
                aria-checked={candidate.id === draft.calendarId}
                onClick={() => {
                  set({ calendarId: candidate.id });
                }}
              >
                <AreaMarker area={candidate.color} />
                {candidate.name}
              </button>
            ))}
          </div>
        </PanelSection>
        <PanelSection
          marker="neutral"
          title="When"
          summary={whenSummary(draft)}
        >
          <div className={styles["stack"]}>
            <SegmentedControl
              label="Timing"
              options={TIMING_OPTIONS}
              value={draft.allDay ? "allDay" : "timed"}
              stretch
              onChange={(timing) => {
                change(withAllDay(latest.current, timing === "allDay"));
              }}
            />
            <div className={styles["pair"]}>
              <TextField
                label="Start date"
                type="date"
                scale="roomy"
                value={draft.startDate}
                {...errorOf("startDate")}
                onChange={(startDate) => {
                  change(withStart(latest.current, { startDate }));
                }}
              />
              {!draft.allDay && (
                <TimeField
                  label="Start time"
                  layout="field"
                  value={timeValue(draft.startTime)}
                  {...errorOf("startTime")}
                  onCommit={(startTime) => {
                    change(withStart(latest.current, { startTime }));
                  }}
                />
              )}
              <TextField
                label="End date"
                type="date"
                scale="roomy"
                value={draft.endDate}
                {...errorOf("endDate")}
                onChange={(endDate) => {
                  set({ endDate });
                }}
              />
              {!draft.allDay && (
                <TimeField
                  label="End time"
                  layout="field"
                  value={timeValue(draft.endTime)}
                  {...errorOf("endTime")}
                  onCommit={(endTime) => {
                    set({ endTime });
                  }}
                />
              )}
            </div>
            {draft.allDay && (
              <Switch
                label={DAY_OFF_LABEL}
                checked={draft.dayOff}
                onChange={(dayOff) => {
                  set({ dayOff });
                }}
              />
            )}
          </div>
        </PanelSection>
        <PanelSection
          marker="neutral"
          title="Repeat"
          summary={repeatSummary(draft)}
        >
          <div className={styles["stack"]}>
            <SegmentedControl
              label="Repeat"
              options={REPEAT_OPTIONS}
              value={draft.repeat}
              stretch
              onChange={(repeat) => {
                set({ repeat });
              }}
            />
            {draft.repeat !== "never" && (
              <div className={styles["pair"]}>
                <TextField
                  label="Every"
                  scale="roomy"
                  inputMode="numeric"
                  value={draft.interval}
                  suffix={periodName(draft.repeat, Number(draft.interval))}
                  {...errorOf("interval")}
                  onChange={(interval) => {
                    if (isIntervalText(interval)) {
                      set({ interval });
                    }
                  }}
                />
                <TextField
                  label="Until"
                  type="date"
                  scale="roomy"
                  value={draft.until}
                  hint="Optional"
                  {...errorOf("until")}
                  onChange={(until) => {
                    set({ until });
                  }}
                />
              </div>
            )}
            {eventId !== null && recurring && (
              <p className={styles["note"]}>
                Changes apply to the whole series.
              </p>
            )}
          </div>
        </PanelSection>
        <PanelSection marker="neutral" title="Notes">
          <TextArea
            label="Event notes"
            labelHidden
            value={draft.notes}
            maxLength={EVENT_NOTES_MAX_LENGTH}
            placeholder="Anything worth remembering"
            {...errorOf("notes")}
            onChange={(notes) => {
              set({ notes });
            }}
          />
        </PanelSection>
      </div>
    </SidePanel>
  );
}

export function EventPanel({
  target,
  calendars,
  actions,
  onClose,
}: EventPanelProps): ReactElement | null {
  const stored = useCalendarEvent(
    target.kind === "edit" ? target.eventId : undefined,
  );
  if (target.kind === "new") {
    return (
      <EventForm
        eventId={null}
        initial={target.draft}
        calendars={calendars}
        actions={actions}
        onClose={onClose}
      />
    );
  }
  if (stored.data === undefined) {
    return null;
  }
  return (
    <EventForm
      key={stored.data.id}
      eventId={stored.data.id}
      initial={draftOfEvent(stored.data)}
      calendars={calendars}
      actions={actions}
      onClose={onClose}
    />
  );
}
