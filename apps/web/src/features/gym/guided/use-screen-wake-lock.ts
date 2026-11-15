import { useEffect } from "react";

export interface WakeLockHandle {
  release(): Promise<void>;
}

export interface WakeLockProvider {
  request(type: "screen"): Promise<WakeLockHandle>;
}

export function browserWakeLock(): WakeLockProvider | null {
  return "wakeLock" in navigator ? navigator.wakeLock : null;
}

export function useScreenWakeLock(
  active: boolean,
  provider: () => WakeLockProvider | null = browserWakeLock,
): void {
  useEffect(() => {
    if (!active) {
      return undefined;
    }
    let held: WakeLockHandle | null = null;
    let stopped = false;

    const release = (handle: WakeLockHandle): void => {
      handle.release().catch(() => undefined);
    };

    const acquire = async (): Promise<void> => {
      const wakeLock = provider();
      if (wakeLock === null || document.visibilityState !== "visible") {
        return;
      }
      try {
        const handle = await wakeLock.request("screen");
        if (stopped) {
          release(handle);
        } else {
          held = handle;
        }
      } catch {
        held = null;
      }
    };

    const acquireWhenVisible = (): void => {
      void acquire();
    };

    void acquire();
    document.addEventListener("visibilitychange", acquireWhenVisible);
    return () => {
      stopped = true;
      document.removeEventListener("visibilitychange", acquireWhenVisible);
      if (held !== null) {
        release(held);
      }
    };
  }, [active, provider]);
}
