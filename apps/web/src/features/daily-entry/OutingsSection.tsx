import { OUTING_DESCRIPTION_MAX_LENGTH } from "@lifeos/contracts";
import { useId, useState, type ReactElement } from "react";
import {
  Button,
  LinkButton,
  NamesField,
  PanelSection,
  TextField,
  TimeField,
  useWording,
} from "../../ui";
import { fieldKeys, type FieldErrors } from "./field-errors";
import {
  canAddOuting,
  describedAs,
  isBlankOuting,
  isEndHeldBack,
  isOutingHeldBack,
  newOuting,
  outingDetail,
  outingEndsNextDay,
  outingsSummary,
  outingTitle,
  peopleIssue,
  withOuting,
  withoutOuting,
  withPeopleTyped,
  type OutingDraft,
} from "./outing-draft";
import styles from "./entry-panel.module.css";
import type { Wording } from "../../style";

export interface OutingsSectionProps {
  outings: readonly OutingDraft[];
  knownPeople: readonly string[];
  errors: FieldErrors;
  onChange: (outings: readonly OutingDraft[]) => void;
}

const COUNTER_FROM_LENGTH = 100;

function optional(error: string | undefined): { error?: string } {
  return error === undefined ? {} : { error };
}

function descriptionHint(
  outing: OutingDraft,
  { messages }: Wording,
): { hint?: string } {
  if (isOutingHeldBack(outing)) {
    return { hint: messages.entry.outings.descriptionNeeded };
  }
  const length = outing.description.length;
  return length >= COUNTER_FROM_LENGTH
    ? { hint: `${String(length)}/${String(OUTING_DESCRIPTION_MAX_LENGTH)}` }
    : {};
}

interface OutingFormProps {
  id: string;
  outing: OutingDraft;
  knownPeople: readonly string[];
  errors: FieldErrors;
  focusDescription: boolean;
  onChange: (outing: OutingDraft) => void;
  onRemove: () => void;
}

function OutingForm({
  id,
  outing,
  knownPeople,
  errors,
  focusDescription,
  onChange,
  onRemove,
}: OutingFormProps): ReactElement {
  const wording = useWording();
  const words = wording.messages.entry.outings;
  const [confirming, setConfirming] = useState(false);
  const error = (field: "description" | "start" | "end" | "people") =>
    errors[fieldKeys.outing(outing.key, field)];
  const endError = isEndHeldBack(outing) ? words.startNeeded : error("end");
  const peopleError = peopleIssue(outing, wording) ?? error("people");

  return (
    <div id={id} className={styles["outingForm"]}>
      <TextField
        label={words.description}
        labelHidden
        placeholder={words.whatAndWhere}
        scale="roomy"
        value={outing.description}
        maxLength={OUTING_DESCRIPTION_MAX_LENGTH}
        autoFocus={focusDescription}
        {...descriptionHint(outing, wording)}
        {...optional(error("description"))}
        onChange={(description) => {
          onChange(describedAs(outing, description));
        }}
      />
      <div className={styles["times"]}>
        <TimeField
          label={words.start}
          layout="field"
          value={outing.start === "" ? null : outing.start}
          validate={(time) =>
            time === outing.end ? words.sameAsEnd : undefined
          }
          {...optional(error("start"))}
          onCommit={(start) => {
            onChange({ ...outing, start });
          }}
          onClear={() => {
            onChange({ ...outing, start: "" });
          }}
        />
        <TimeField
          label={words.end}
          layout="field"
          value={outing.end === "" ? null : outing.end}
          validate={(time) =>
            time === outing.start ? words.sameAsStart : undefined
          }
          {...optional(endError)}
          onCommit={(end) => {
            onChange({ ...outing, end });
          }}
          onClear={() => {
            onChange({ ...outing, end: "" });
          }}
        />
      </div>
      {outingEndsNextDay(outing) && (
        <p className={styles["nextDay"]}>{words.endsNextDay}</p>
      )}
      <NamesField
        label={words.people}
        placeholder={words.peoplePlaceholder}
        value={outing.people}
        known={knownPeople}
        {...optional(peopleError)}
        onChange={(people, completedNames) => {
          onChange(withPeopleTyped(outing, people, completedNames));
        }}
      />
      {confirming ? (
        <div className={styles["outingConfirm"]} role="group">
          <p className={styles["outingQuestion"]}>{words.removeQuestion}</p>
          <Button
            onClick={() => {
              setConfirming(false);
            }}
          >
            {wording.messages.common.cancel}
          </Button>
          <Button variant="danger" onClick={onRemove}>
            {words.remove}
          </Button>
        </div>
      ) : (
        <div className={styles["outingActions"]}>
          <LinkButton
            onClick={() => {
              setConfirming(true);
            }}
          >
            {words.remove}
          </LinkButton>
        </div>
      )}
    </div>
  );
}

export function OutingsSection({
  outings,
  knownPeople,
  errors,
  onChange,
}: OutingsSectionProps): ReactElement {
  const wording = useWording();
  const words = wording.messages.entry.outings;
  const formId = useId();
  const [openKey, setOpenKey] = useState<number | null>(null);
  const [addedKey, setAddedKey] = useState<number | null>(null);
  const sectionError = errors[fieldKeys.outings];

  const settled = (): readonly OutingDraft[] =>
    outings.filter(
      (outing) => outing.key !== openKey || !isBlankOuting(outing),
    );

  const toggle = (key: number): void => {
    const kept = settled();
    if (kept.length !== outings.length) {
      onChange(kept);
    }
    setAddedKey(null);
    setOpenKey(openKey === key ? null : key);
  };

  const add = (): void => {
    const kept = settled();
    const added = newOuting(kept);
    onChange([...kept, added]);
    setAddedKey(added.key);
    setOpenKey(added.key);
  };

  const remove = (key: number): void => {
    onChange(withoutOuting(outings, key));
    setOpenKey(null);
    setAddedKey(null);
  };

  return (
    <PanelSection
      marker="social"
      title={words.title}
      summary={outingsSummary(outings, wording)}
      anchor="outings"
      {...optional(sectionError)}
    >
      {outings.length > 0 && (
        <ul className={styles["outings"]} aria-label={words.ofTheDay}>
          {outings.map((outing) => {
            const open = outing.key === openKey;
            const detail = outingDetail(outing, wording);
            const id = `${formId}-${String(outing.key)}`;
            return (
              <li key={outing.key} className={styles["outing"]}>
                <button
                  type="button"
                  className={styles["outingRow"]}
                  aria-expanded={open}
                  aria-controls={open ? id : undefined}
                  onClick={() => {
                    toggle(outing.key);
                  }}
                >
                  <span className={styles["outingTitle"]}>
                    {outingTitle(outing, wording)}
                  </span>
                  {detail !== null && (
                    <span className={styles["outingDetail"]}>{detail}</span>
                  )}
                </button>
                {open && (
                  <OutingForm
                    id={id}
                    outing={outing}
                    knownPeople={knownPeople}
                    errors={errors}
                    focusDescription={outing.key === addedKey}
                    onChange={(changed) => {
                      onChange(withOuting(outings, changed));
                    }}
                    onRemove={() => {
                      remove(outing.key);
                    }}
                  />
                )}
              </li>
            );
          })}
        </ul>
      )}
      <div className={styles["addOuting"]}>
        <Button disabled={!canAddOuting(outings)} onClick={add}>
          {words.add}
        </Button>
      </div>
    </PanelSection>
  );
}
