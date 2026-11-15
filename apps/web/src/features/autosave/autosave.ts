export type AutosaveStatus = "idle" | "saving" | "saved" | "failed";

export interface AutosaveFailure<Payload> {
  readonly payload: Payload;
  readonly error: unknown;
}

export interface AutosaveState<Payload> {
  readonly status: AutosaveStatus;
  readonly failures: ReadonlyMap<string, AutosaveFailure<Payload>>;
}

export interface AutosaveOptions<Payload> {
  readonly delayMilliseconds: number;
  readonly save: (payload: Payload) => Promise<unknown>;
  readonly onChange: (state: AutosaveState<Payload>) => void;
}

export const AUTOSAVE_DELAY_MILLISECONDS = 700;

export function idleAutosaveState<Payload>(): AutosaveState<Payload> {
  return { status: "idle", failures: new Map() };
}

export class Autosave<Payload> {
  private readonly waiting = new Map<string, Payload>();
  private readonly failures = new Map<string, AutosaveFailure<Payload>>();
  private timer: ReturnType<typeof setTimeout> | undefined;
  private sending: Promise<void> | undefined;
  private inFlight = false;
  private savedOnce = false;

  constructor(private readonly options: AutosaveOptions<Payload>) {}

  change(key: string, payload: Payload): void {
    this.waiting.set(key, payload);
    this.failures.delete(key);
    this.restartTimer();
    this.report();
  }

  flush(): Promise<void> {
    this.clearTimer();
    return this.send();
  }

  retry(): Promise<void> {
    for (const [key, failure] of this.failures) {
      if (!this.waiting.has(key)) {
        this.waiting.set(key, failure.payload);
      }
    }
    this.failures.clear();
    this.report();
    return this.flush();
  }

  dispose(): void {
    this.clearTimer();
  }

  private restartTimer(): void {
    this.clearTimer();
    this.timer = setTimeout(() => {
      this.timer = undefined;
      void this.send();
    }, this.options.delayMilliseconds);
  }

  private clearTimer(): void {
    if (this.timer !== undefined) {
      clearTimeout(this.timer);
      this.timer = undefined;
    }
  }

  private send(): Promise<void> {
    this.sending ??= this.sendWaiting().finally(() => {
      this.sending = undefined;
      this.report();
    });
    return this.sending;
  }

  private async sendWaiting(): Promise<void> {
    for (;;) {
      const next = this.waiting.entries().next().value;
      if (next === undefined || this.timer !== undefined) {
        return;
      }
      const [key, payload] = next;
      this.waiting.delete(key);
      this.inFlight = true;
      this.report();
      try {
        await this.options.save(payload);
        this.savedOnce = true;
      } catch (error) {
        if (!this.waiting.has(key)) {
          this.failures.set(key, { payload, error });
        }
      } finally {
        this.inFlight = false;
      }
    }
  }

  private status(): AutosaveStatus {
    if (this.waiting.size > 0 || this.inFlight) {
      return "saving";
    }
    if (this.failures.size > 0) {
      return "failed";
    }
    return this.savedOnce ? "saved" : "idle";
  }

  private report(): void {
    this.options.onChange({
      status: this.status(),
      failures: new Map(this.failures),
    });
  }
}
