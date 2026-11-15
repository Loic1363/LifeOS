export interface Person {
  readonly id: number;
  readonly name: string;
}

export function inNameOrder(people: readonly Person[]): readonly Person[] {
  return [...people].sort(
    (left, right) =>
      left.name.localeCompare(right.name, "en", { sensitivity: "base" }) ||
      left.id - right.id,
  );
}
