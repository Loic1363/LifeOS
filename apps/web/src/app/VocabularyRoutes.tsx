import type { SightingPlace } from "@lifeos/contracts";
import type { ReactElement } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router";
import { BookVocabularyPage } from "../features/learning/BookVocabularyPage";
import { locationOfPlace } from "../features/learning/LearningPage";
import { SeriesVocabularyPage } from "../features/learning/SeriesVocabularyPage";
import {
  LEARNING_VIEW_PARAMETER,
  learningParametersOf,
  recordIdOf,
} from "./LearningRoute";
import { NotFoundRoute } from "./NotFoundRoute";
import {
  areaPath,
  VOCABULARY_EPISODE_PARAMETER,
  VOCABULARY_WORD_PARAMETER,
} from "./paths";

const BOOKS_VIEW = "books";

function learningPagePath(parameters: Record<string, string>): string {
  const query = new URLSearchParams(parameters).toString();
  return query === ""
    ? areaPath("learning")
    : `${areaPath("learning")}?${query}`;
}

function placePath(place: SightingPlace): string {
  return learningPagePath(learningParametersOf(locationOfPlace(place)));
}

function withWord(
  parameters: URLSearchParams,
  wordId: number | null,
): URLSearchParams {
  const changed = new URLSearchParams(parameters);
  if (wordId === null) {
    changed.delete(VOCABULARY_WORD_PARAMETER);
  } else {
    changed.set(VOCABULARY_WORD_PARAMETER, String(wordId));
  }
  return changed;
}

export function SeriesVocabularyRoute(): ReactElement {
  const seriesId = recordIdOf(useParams()["id"]);
  const [parameters, setParameters] = useSearchParams();
  const navigate = useNavigate();
  if (seriesId === null) {
    return <NotFoundRoute />;
  }
  return (
    <SeriesVocabularyPage
      key={seriesId}
      seriesId={seriesId}
      episodeId={recordIdOf(parameters.get(VOCABULARY_EPISODE_PARAMETER))}
      wordId={recordIdOf(parameters.get(VOCABULARY_WORD_PARAMETER))}
      onBack={() => {
        void navigate(learningPagePath({}));
      }}
      onOpenWord={(wordId) => {
        setParameters(withWord(parameters, wordId));
      }}
      onOpenPlace={(place) => {
        void navigate(placePath(place));
      }}
    />
  );
}

export function BookVocabularyRoute(): ReactElement {
  const bookId = recordIdOf(useParams()["id"]);
  const [parameters, setParameters] = useSearchParams();
  const navigate = useNavigate();
  if (bookId === null) {
    return <NotFoundRoute />;
  }
  return (
    <BookVocabularyPage
      key={bookId}
      bookId={bookId}
      wordId={recordIdOf(parameters.get(VOCABULARY_WORD_PARAMETER))}
      onBack={() => {
        void navigate(
          learningPagePath({ [LEARNING_VIEW_PARAMETER]: BOOKS_VIEW }),
        );
      }}
      onOpenWord={(wordId) => {
        setParameters(withWord(parameters, wordId));
      }}
      onOpenPlace={(place) => {
        void navigate(placePath(place));
      }}
    />
  );
}
