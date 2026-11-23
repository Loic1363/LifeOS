import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactElement,
} from "react";
import {
  Breadcrumb,
  type BreadcrumbItem,
  type BreadcrumbProps,
} from "../Breadcrumb/Breadcrumb";
import styles from "./PathBar.module.css";

export interface PathBarProps {
  label: string;
  items: readonly BreadcrumbItem[];
  path: string;
  editing: boolean;
  fieldLabel?: string;
  editLabel?: string;
  error?: string | null;
  onFollow: BreadcrumbProps["onFollow"];
  onEdit: () => void;
  onSubmit: (path: string) => void;
  onCancel: () => void;
}

interface PathFieldProps {
  label: string;
  path: string;
  error: string | null;
  onSubmit: (path: string) => void;
  onCancel: () => void;
}

function PathField({
  label,
  path,
  error,
  onSubmit,
  onCancel,
}: PathFieldProps): ReactElement {
  const [text, setText] = useState(path);
  const field = useRef<HTMLInputElement>(null);
  const errorId = useId();

  useEffect(() => {
    field.current?.focus();
    field.current?.select();
  }, []);

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.key === "Enter") {
      event.preventDefault();
      onSubmit(text);
    } else if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      onCancel();
    }
  };

  return (
    <>
      <input
        ref={field}
        type="text"
        className={styles["field"]}
        aria-label={label}
        aria-invalid={error !== null}
        aria-describedby={error === null ? undefined : errorId}
        autoComplete="off"
        spellCheck={false}
        value={text}
        onChange={(event) => {
          setText(event.target.value);
        }}
        onKeyDown={onKeyDown}
        onBlur={onCancel}
      />
      {error !== null && (
        <p id={errorId} className={styles["error"]} role="alert">
          {error}
        </p>
      )}
    </>
  );
}

export function PathBar({
  label,
  items,
  path,
  editing,
  fieldLabel = "Path",
  editLabel = "Edit the path",
  error = null,
  onFollow,
  onEdit,
  onSubmit,
  onCancel,
}: PathBarProps): ReactElement {
  return (
    <div className={styles["bar"]} data-editing={editing}>
      {editing ? (
        <PathField
          label={fieldLabel}
          path={path}
          error={error}
          onSubmit={onSubmit}
          onCancel={onCancel}
        />
      ) : (
        <>
          <Breadcrumb
            label={label}
            items={items}
            size="md"
            onFollow={onFollow}
          />
          <button
            type="button"
            className={styles["blank"]}
            aria-label={editLabel}
            title={editLabel}
            onClick={onEdit}
          />
        </>
      )}
    </div>
  );
}
