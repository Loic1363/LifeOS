import { FILES_NAME_MAX_LENGTH } from "@lifeos/contracts";
import { useState, type ReactElement } from "react";
import { Button, TextField } from "../../ui";
import styles from "./files.module.css";

export interface NameFormProps {
  label: string;
  fieldLabel: string;
  initialName: string;
  submitLabel: string;
  error: string | null;
  busy: boolean;
  onSubmit: (name: string) => void;
  onCancel: () => void;
}

export function NameForm({
  label,
  fieldLabel,
  initialName,
  submitLabel,
  error,
  busy,
  onSubmit,
  onCancel,
}: NameFormProps): ReactElement {
  const [name, setName] = useState(initialName);
  const trimmed = name.trim();
  const submit = (): void => {
    if (trimmed !== "" && !busy) {
      onSubmit(trimmed);
    }
  };
  return (
    <form
      className={styles["nameForm"]}
      aria-label={label}
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.stopPropagation();
          onCancel();
        }
      }}
    >
      <TextField
        label={fieldLabel}
        value={name}
        maxLength={FILES_NAME_MAX_LENGTH}
        autoFocus
        {...(error === null ? {} : { error })}
        onChange={setName}
      />
      <span className={styles["nameFormActions"]}>
        <Button onClick={onCancel}>Cancel</Button>
        <Button
          variant="primary"
          disabled={trimmed === "" || busy}
          onClick={submit}
        >
          {submitLabel}
        </Button>
      </span>
    </form>
  );
}
