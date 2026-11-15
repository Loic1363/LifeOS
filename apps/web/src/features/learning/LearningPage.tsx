import type { SightingPlace } from "@lifeos/contracts";
import type { ReactElement } from "react";
import { AreaMarker, areaLabels, PageHeader, SegmentedControl } from "../../ui";
import { BookPanel } from "./BookPanel";
import { BooksLibrary } from "./BooksLibrary";
import styles from "./learning.module.css";
import { ManualBookPanel } from "./ManualBookPanel";
import { SeriesLibrary } from "./SeriesLibrary";
import { SeriesPanel } from "./SeriesPanel";
import {
  bookVocabularyTarget,
  seriesVocabularyTarget,
  type VocabularyTarget,
} from "./vocabulary-target";
import { VocabularyView } from "./VocabularyView";
import { WordPanel } from "./WordPanel";

export type LearningView = "series" | "books" | "vocabulary";

export type LearningPanel =
  | { readonly kind: "series"; readonly id: number }
  | { readonly kind: "book"; readonly id: number }
  | { readonly kind: "word"; readonly id: number }
  | { readonly kind: "new-book" };

export interface LearningLocation {
  readonly view: LearningView;
  readonly panel: LearningPanel | null;
}

export interface LearningPageProps {
  location: LearningLocation;
  onNavigate: (location: LearningLocation) => void;
  onOpenVocabulary: (target: VocabularyTarget) => void;
}

const VIEW_OPTIONS = [
  { value: "series", label: "Series" },
  { value: "books", label: "Books" },
  { value: "vocabulary", label: "Vocabulary" },
] as const;

export function locationOfPlace(place: SightingPlace): LearningLocation {
  return place.kind === "episode"
    ? { view: "series", panel: { kind: "series", id: place.seriesId } }
    : { view: "books", panel: { kind: "book", id: place.bookId } };
}

export function LearningPage({
  location,
  onNavigate,
  onOpenVocabulary,
}: LearningPageProps): ReactElement {
  const { view, panel } = location;
  const closePanel = (): void => {
    onNavigate({ view, panel: null });
  };
  const openWord = (id: number): void => {
    onNavigate({ view: "vocabulary", panel: { kind: "word", id } });
  };

  return (
    <div className={styles["page"]}>
      <PageHeader
        icon={<AreaMarker area="learning" size="md" />}
        title={areaLabels.learning}
      >
        <SegmentedControl
          label="Library"
          options={VIEW_OPTIONS}
          value={view}
          onChange={(chosen) => {
            onNavigate({ view: chosen, panel: null });
          }}
        />
      </PageHeader>
      {view === "series" && (
        <SeriesLibrary
          onOpen={(id) => {
            onNavigate({ view, panel: { kind: "series", id } });
          }}
          onOpenVocabulary={(id) => {
            onOpenVocabulary(seriesVocabularyTarget(id));
          }}
        />
      )}
      {view === "books" && (
        <BooksLibrary
          onOpen={(id) => {
            onNavigate({ view, panel: { kind: "book", id } });
          }}
          onEnterByHand={() => {
            onNavigate({ view, panel: { kind: "new-book" } });
          }}
        />
      )}
      {view === "vocabulary" && (
        <VocabularyView onOpen={openWord} onOpenVocabulary={onOpenVocabulary} />
      )}
      {panel?.kind === "series" && (
        <SeriesPanel
          key={panel.id}
          seriesId={panel.id}
          onOpenVocabulary={(episodeId) => {
            onOpenVocabulary(seriesVocabularyTarget(panel.id, episodeId));
          }}
          onClose={closePanel}
        />
      )}
      {panel?.kind === "book" && (
        <BookPanel
          key={panel.id}
          bookId={panel.id}
          onOpenWord={openWord}
          onOpenVocabulary={() => {
            onOpenVocabulary(bookVocabularyTarget(panel.id));
          }}
          onClose={closePanel}
        />
      )}
      {panel?.kind === "word" && (
        <WordPanel
          key={panel.id}
          wordId={panel.id}
          onOpenPlace={(place) => {
            onNavigate(locationOfPlace(place));
          }}
          onClose={closePanel}
        />
      )}
      {panel?.kind === "new-book" && (
        <ManualBookPanel
          onClose={closePanel}
          onAdded={(id) => {
            onNavigate({ view: "books", panel: { kind: "book", id } });
          }}
        />
      )}
    </div>
  );
}
