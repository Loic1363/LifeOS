export interface StoredPin {
  readonly id: number;
  readonly path: string;
}

export interface QuickAccessRepository {
  list(): Promise<readonly StoredPin[]>;
  add(path: string): Promise<void>;
  remove(id: number): Promise<boolean>;
  reorder(ids: readonly number[]): Promise<void>;
  relocate(
    moved: readonly StoredPin[],
    dropped: readonly number[],
  ): Promise<void>;
}

export const QUICK_ACCESS_REPOSITORY = Symbol("QuickAccessRepository");
