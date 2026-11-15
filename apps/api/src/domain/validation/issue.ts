export interface Issue {
  readonly path: readonly string[];
  readonly message: string;
}

export type Validated<T> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly issues: readonly Issue[] };

export function issue(path: readonly string[], message: string): Issue {
  return { path, message };
}

export function valid<T>(value: T): Validated<T> {
  return { ok: true, value };
}

export function invalid<T>(issues: readonly Issue[]): Validated<T> {
  return { ok: false, issues };
}

export function invalidField<T>(
  path: readonly string[],
  message: string,
): Validated<T> {
  return invalid([issue(path, message)]);
}

export function formatIssuePath(path: readonly string[]): string {
  return path.join(".");
}

export class IssueCollector {
  private readonly collected: Issue[] = [];

  add(path: readonly string[], message: string): void {
    this.collected.push(issue(path, message));
  }

  addAll(issues: readonly Issue[]): void {
    this.collected.push(...issues);
  }

  take<T>(validated: Validated<T>, fallback: T): T {
    if (validated.ok) {
      return validated.value;
    }
    this.addAll(validated.issues);
    return fallback;
  }

  get empty(): boolean {
    return this.collected.length === 0;
  }

  get issues(): readonly Issue[] {
    return this.collected;
  }

  result<T>(build: () => T): Validated<T> {
    return this.empty ? valid(build()) : invalid(this.collected);
  }
}
