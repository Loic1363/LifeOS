export type VocabularyTarget =
  | {
      readonly kind: "series";
      readonly seriesId: number;
      readonly episodeId: number | null;
    }
  | { readonly kind: "book"; readonly bookId: number };

export function seriesVocabularyTarget(
  seriesId: number,
  episodeId: number | null = null,
): VocabularyTarget {
  return { kind: "series", seriesId, episodeId };
}

export function bookVocabularyTarget(bookId: number): VocabularyTarget {
  return { kind: "book", bookId };
}
