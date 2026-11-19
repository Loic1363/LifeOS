import type { Clock } from "../../application/clock.js";
import {
  type FilesError,
  filesUnreachable,
} from "../../application/files/files-error.js";

export class DriveReachability {
  private unreachableUntil = 0;

  constructor(
    private readonly clock: Clock,
    private readonly windowMs: number,
  ) {}

  refuseWhileUnreachable(): void {
    if (this.clock.now().getTime() < this.unreachableUntil) {
      throw filesUnreachable();
    }
  }

  markUnreachable(): FilesError {
    this.unreachableUntil = this.clock.now().getTime() + this.windowMs;
    return filesUnreachable();
  }
}
