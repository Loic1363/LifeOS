import type { LearningLanguage } from "@lifeos/contracts";
import { useState, type ReactElement } from "react";
import { useBookShelf } from "../../data";
import {
  EmptySurface,
  MediaTile,
  useNarrowViewport,
  type MediaTileLayout,
} from "../../ui";
import { LoadFailure } from "../areas/LoadFailure";
import { BookSearch } from "./BookSearch";
import { BOOK_STATUS_LABELS } from "./learning-labels";
import { bookLines, groupByStatus } from "./library-view";
import styles from "./learning.module.css";

export interface BooksLibraryProps {
  onOpen: (bookId: number) => void;
  onEnterByHand: () => void;
}

export const NO_BOOKS =
  "No book yet. Search above, or enter one by hand, to add the first one.";

export function BooksLibrary({
  onOpen,
  onEnterByHand,
}: BooksLibraryProps): ReactElement {
  const shelf = useBookShelf();
  const narrow = useNarrowViewport();
  const [language, setLanguage] = useState<LearningLanguage>("french");
  const groups = groupByStatus(shelf.data?.books ?? [], BOOK_STATUS_LABELS);

  return (
    <div className={styles["library"]}>
      <BookSearch
        language={language}
        onLanguageChange={setLanguage}
        onAdded={onOpen}
        onEnterByHand={onEnterByHand}
      />
      <LoadFailure queries={[shelf]} message="Couldn't load the books" />
      {shelf.data !== undefined && groups.length === 0 && (
        <EmptySurface message={NO_BOOKS} />
      )}
      {groups.map((group) => {
        const layout: MediaTileLayout = narrow
          ? "row"
          : group.status === "in_progress"
            ? "feature"
            : "shelf";
        return (
          <section
            key={group.status}
            className={styles["group"]}
            aria-label={group.label}
          >
            <h2 className={styles["groupHeading"]}>
              {group.label}
              <span className={styles["groupCount"]}>{group.items.length}</span>
            </h2>
            <div className={styles["shelf"]} data-layout={layout}>
              {group.items.map((book) => (
                <MediaTile
                  key={book.id}
                  title={book.title}
                  coverSrc={book.coverUrl}
                  lines={bookLines(book)}
                  layout={layout}
                  openLabel={`Open ${book.title}`}
                  onOpen={() => {
                    onOpen(book.id);
                  }}
                />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
