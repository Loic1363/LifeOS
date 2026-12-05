import type { ReactElement } from "react";
import { useNavigate, useSearchParams } from "react-router";
import {
  LearningPage,
  type LearningLocation,
  type LearningPanel,
  type LearningView,
} from "../features/learning/LearningPage";
import type { VocabularyTarget } from "../features/learning/vocabulary-target";
import { bookVocabularyPath, seriesVocabularyPath } from "./paths";

export const LEARNING_VIEW_PARAMETER = "view";
export const LEARNING_SERIES_PARAMETER = "series";
export const LEARNING_BOOK_PARAMETER = "book";
export const LEARNING_VIDEO_PARAMETER = "video";
export const LEARNING_WORD_PARAMETER = "word";
export const LEARNING_NEW_PARAMETER = "new";

const NEW_BOOK = "book";
const RECORD_ID = /^[1-9]\d{0,8}$/;
const VIEWS_IN_ADDRESS: readonly LearningView[] = [
  "videos",
  "books",
  "vocabulary",
];

export function recordIdOf(text: string | null | undefined): number | null {
  return text != null && RECORD_ID.test(text) ? Number(text) : null;
}

export function vocabularyPathOf(target: VocabularyTarget): string {
  return target.kind === "series"
    ? seriesVocabularyPath(target.seriesId, target.episodeId)
    : bookVocabularyPath(target.bookId);
}

function viewOf(text: string | null): LearningView {
  return VIEWS_IN_ADDRESS.find((view) => view === text) ?? "series";
}

export function learningLocationOf(
  parameters: URLSearchParams,
): LearningLocation {
  const seriesId = recordIdOf(parameters.get(LEARNING_SERIES_PARAMETER));
  const bookId = recordIdOf(parameters.get(LEARNING_BOOK_PARAMETER));
  const wordId = recordIdOf(parameters.get(LEARNING_WORD_PARAMETER));
  const videoId = recordIdOf(parameters.get(LEARNING_VIDEO_PARAMETER));
  if (videoId !== null) {
    return { view: "videos", panel: { kind: "video", id: videoId } };
  }
  if (seriesId !== null) {
    return { view: "series", panel: { kind: "series", id: seriesId } };
  }
  if (bookId !== null) {
    return { view: "books", panel: { kind: "book", id: bookId } };
  }
  if (wordId !== null) {
    return { view: "vocabulary", panel: { kind: "word", id: wordId } };
  }
  return parameters.get(LEARNING_NEW_PARAMETER) === NEW_BOOK
    ? { view: "books", panel: { kind: "new-book" } }
    : { view: viewOf(parameters.get(LEARNING_VIEW_PARAMETER)), panel: null };
}

function panelParameters(panel: LearningPanel | null): Record<string, string> {
  if (panel === null) {
    return {};
  }
  if (panel.kind === "series") {
    return { [LEARNING_SERIES_PARAMETER]: String(panel.id) };
  }
  if (panel.kind === "word") {
    return { [LEARNING_WORD_PARAMETER]: String(panel.id) };
  }
  if (panel.kind === "video") {
    return { [LEARNING_VIDEO_PARAMETER]: String(panel.id) };
  }
  return panel.kind === "book"
    ? { [LEARNING_BOOK_PARAMETER]: String(panel.id) }
    : { [LEARNING_NEW_PARAMETER]: NEW_BOOK };
}

export function learningParametersOf(
  location: LearningLocation,
): Record<string, string> {
  return {
    ...(location.view === "series"
      ? {}
      : { [LEARNING_VIEW_PARAMETER]: location.view }),
    ...panelParameters(location.panel),
  };
}

export function LearningRoute(): ReactElement {
  const [parameters, setParameters] = useSearchParams();
  const navigate = useNavigate();
  return (
    <LearningPage
      location={learningLocationOf(parameters)}
      onNavigate={(location) => {
        setParameters(learningParametersOf(location));
      }}
      onOpenVocabulary={(target) => {
        void navigate(vocabularyPathOf(target));
      }}
    />
  );
}
