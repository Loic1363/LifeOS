export interface BookResultDetails {
  readonly language: string | null;
  readonly pageCount: number | null;
  readonly coverId: number | null;
}

export function isBareResult(result: BookResultDetails): boolean {
  return (
    result.coverId === null &&
    result.pageCount === null &&
    result.language === null
  );
}

export function bareResultsLast<Result extends BookResultDetails>(
  results: readonly Result[],
): readonly Result[] {
  return [
    ...results.filter((result) => !isBareResult(result)),
    ...results.filter(isBareResult),
  ];
}
