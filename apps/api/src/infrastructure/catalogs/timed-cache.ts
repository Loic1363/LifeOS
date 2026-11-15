import type { Now } from "./catalog-http.js";

interface CachedValue<Value> {
  readonly value: Value;
  readonly expiresAt: number;
}

export class TimedCache<Value> {
  private readonly entries = new Map<string, CachedValue<Value>>();

  constructor(
    private readonly lifetimeMilliseconds: number,
    private readonly capacity: number,
    private readonly now: Now,
  ) {}

  get(key: string): Value | undefined {
    const entry = this.entries.get(key);
    if (entry === undefined) {
      return undefined;
    }
    if (entry.expiresAt <= this.now()) {
      this.entries.delete(key);
      return undefined;
    }
    return entry.value;
  }

  set(key: string, value: Value): void {
    this.entries.delete(key);
    this.entries.set(key, {
      value,
      expiresAt: this.now() + this.lifetimeMilliseconds,
    });
    while (this.entries.size > this.capacity) {
      const oldest = this.entries.keys().next();
      if (oldest.done === true) {
        return;
      }
      this.entries.delete(oldest.value);
    }
  }
}
