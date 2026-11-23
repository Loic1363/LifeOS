import type {
  QuickAccessRepository,
  StoredPin,
} from "../src/application/files/quick-access-repository.js";

export class FakeQuickAccessRepository implements QuickAccessRepository {
  pins: StoredPin[] = [];
  private lastId = 0;

  list(): Promise<readonly StoredPin[]> {
    return Promise.resolve([...this.pins]);
  }

  add(path: string): Promise<void> {
    this.lastId += 1;
    this.pins.push({ id: this.lastId, path });
    return Promise.resolve();
  }

  remove(id: number): Promise<boolean> {
    const kept = this.pins.filter((pin) => pin.id !== id);
    const removed = kept.length < this.pins.length;
    this.pins = kept;
    return Promise.resolve(removed);
  }

  reorder(ids: readonly number[]): Promise<void> {
    this.pins = [...this.pins].sort(
      (first, second) => ids.indexOf(first.id) - ids.indexOf(second.id),
    );
    return Promise.resolve();
  }

  relocate(
    moved: readonly StoredPin[],
    dropped: readonly number[],
  ): Promise<void> {
    this.pins = this.pins
      .filter((pin) => !dropped.includes(pin.id))
      .map((pin) => moved.find((change) => change.id === pin.id) ?? pin);
    return Promise.resolve();
  }
}
