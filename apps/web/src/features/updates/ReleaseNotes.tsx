import type { ReactElement } from "react";
import { type NotesInline, parseReleaseNotes } from "./release-notes";
import styles from "./updates.module.css";

export interface ReleaseNotesProps {
  notes: string;
  sourceUrl: string;
  scroll?: boolean;
}

export const EMPTY_NOTES = "This version has no notes.";

function Inline({ parts }: { parts: readonly NotesInline[] }): ReactElement {
  return (
    <>
      {parts.map((part, index) => {
        const key = `${String(index)}-${part.kind}`;
        switch (part.kind) {
          case "strong":
            return <strong key={key}>{part.text}</strong>;
          case "code":
            return (
              <code key={key} className={styles["notesCode"]}>
                {part.text}
              </code>
            );
          case "link":
            return part.href === null ? (
              <span key={key}>{part.text}</span>
            ) : (
              <a
                key={key}
                className={styles["notesLink"]}
                href={part.href}
                target="_blank"
                rel="noreferrer noopener"
              >
                {part.text}
              </a>
            );
          case "text":
            return <span key={key}>{part.text}</span>;
        }
      })}
    </>
  );
}

export function ReleaseNotes({
  notes,
  sourceUrl,
  scroll = false,
}: ReleaseNotesProps): ReactElement {
  const blocks = parseReleaseNotes(notes, sourceUrl);
  return (
    <div
      className={`${styles["notes"] ?? ""} ${scroll ? (styles["notesScroll"] ?? "") : ""}`}
    >
      {blocks.length === 0 && <p className={styles["note"]}>{EMPTY_NOTES}</p>}
      {blocks.map((block, index) => {
        const key = `${String(index)}-${block.kind}`;
        switch (block.kind) {
          case "heading":
            return (
              <h3 key={key} className={styles["notesHeading"]}>
                <Inline parts={block.inline} />
              </h3>
            );
          case "paragraph":
            return (
              <p key={key} className={styles["notesParagraph"]}>
                <Inline parts={block.inline} />
              </p>
            );
          case "list":
            return (
              <ul key={key} className={styles["notesList"]}>
                {block.items.map((item, itemIndex) => (
                  <li key={String(itemIndex)}>
                    <Inline parts={item} />
                  </li>
                ))}
              </ul>
            );
        }
      })}
    </div>
  );
}
