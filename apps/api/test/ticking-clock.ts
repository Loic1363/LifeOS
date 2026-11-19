import type { Clock } from "../src/application/clock.js";

export class TickingClock implements Clock {
  private elapsedMs = 0;

  constructor(
    private readonly start: Date,
    private readonly stepMs: number,
  ) {}

  now(): Date {
    const instant = new Date(this.start.getTime() + this.elapsedMs);
    this.elapsedMs += this.stepMs;
    return instant;
  }
}
