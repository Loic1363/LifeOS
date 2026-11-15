import { useState, type ReactElement } from "react";
import { useLearningActions } from "../../data";
import { Button, PanelSection, SidePanel, StatusNote } from "../../ui";
import {
  EMPTY_BOOK_FORM,
  bookFormError,
  descriptionOf,
  type BookForm,
} from "./book-form";
import { BookFields } from "./BookFields";
import styles from "./learning.module.css";
import { useLearningAction } from "./use-learning-action";

export interface ManualBookPanelProps {
  onClose: () => void;
  onAdded: (bookId: number) => void;
}

export function ManualBookPanel({
  onClose,
  onAdded,
}: ManualBookPanelProps): ReactElement {
  const [form, setForm] = useState<BookForm>(EMPTY_BOOK_FORM);
  const [attempted, setAttempted] = useState(false);
  const actions = useLearningActions();
  const action = useLearningAction();
  const problem = attempted ? bookFormError(form) : null;

  const add = (): void => {
    setAttempted(true);
    if (bookFormError(form) !== null || action.pending) {
      return;
    }
    void action.run(async () => {
      const added = await actions.addBook({
        source: "manual",
        ...descriptionOf(form),
      });
      onAdded(added.id);
    }, "The book couldn't be added.");
  };

  return (
    <SidePanel
      open
      label="Add a book by hand"
      closeLabel="Close the book panel"
      onClose={onClose}
      header={
        <>
          <h2 className={styles["panelTitle"]}>Add a book by hand</h2>
          <span className={styles["panelStatus"]}>
            {(problem ?? action.error) !== null && (
              <StatusNote
                tone="error"
                text={problem ?? action.error ?? ""}
                indicator="dot"
              />
            )}
          </span>
        </>
      }
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" disabled={action.pending} onClick={add}>
            Add book
          </Button>
        </>
      }
    >
      <div className={styles["cards"]}>
        <PanelSection marker="learning" title="Book">
          <BookFields form={form} autoFocus onChange={setForm} />
        </PanelSection>
      </div>
    </SidePanel>
  );
}
