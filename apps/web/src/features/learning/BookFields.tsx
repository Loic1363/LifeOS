import type { ReactElement } from "react";
import { LEARNING_TITLE_MAX_LENGTH } from "@lifeos/contracts";
import { ChipGroup, TextField } from "../../ui";
import { isPageText, type BookForm } from "./book-form";
import { LANGUAGE_OPTIONS } from "./learning-labels";
import styles from "./learning.module.css";

export interface BookFieldsProps {
  form: BookForm;
  autoFocus?: boolean;
  onChange: (form: BookForm) => void;
}

export function BookFields({
  form,
  autoFocus = false,
  onChange,
}: BookFieldsProps): ReactElement {
  return (
    <div className={styles["fields"]}>
      <TextField
        label="Title"
        value={form.title}
        maxLength={LEARNING_TITLE_MAX_LENGTH}
        autoFocus={autoFocus}
        onChange={(title) => {
          onChange({ ...form, title });
        }}
      />
      <TextField
        label="Authors"
        value={form.authors}
        hint="Separate several authors with commas"
        onChange={(authors) => {
          onChange({ ...form, authors });
        }}
      />
      <div className={styles["fieldRow"]}>
        <span className={styles["languageChoice"]}>
          <span className={styles["choiceLabel"]} aria-hidden="true">
            Language
          </span>
          <ChipGroup
            label="Language of the book"
            options={LANGUAGE_OPTIONS}
            value={form.language}
            onChange={(language) => {
              onChange({ ...form, language });
            }}
          />
        </span>
        <TextField
          label="Page count"
          value={form.pageCount}
          width="md"
          inputMode="numeric"
          suffix="pages"
          onChange={(pageCount) => {
            if (isPageText(pageCount)) {
              onChange({ ...form, pageCount });
            }
          }}
        />
      </div>
    </div>
  );
}
