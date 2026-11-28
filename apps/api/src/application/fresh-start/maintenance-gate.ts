export class MaintenanceGate {
  private holder: string | null = null;

  get heldBy(): string | null {
    return this.holder;
  }

  async exclusively<T>(
    label: string,
    refuse: (holder: string) => Error,
    work: () => Promise<T>,
  ): Promise<T> {
    if (this.holder !== null) {
      throw refuse(this.holder);
    }
    this.holder = label;
    try {
      return await work();
    } finally {
      this.holder = null;
    }
  }
}

export const MAINTENANCE_GATE = Symbol("MaintenanceGate");
