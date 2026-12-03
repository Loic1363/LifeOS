import { connect } from "node:net";

export const LOOPBACK_HOSTS = ["127.0.0.1", "::1"] as const;

const CONNECT_TIMEOUT_MS = 1000;

function answersOn(port: number, host: string): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = connect({ port, host });
    const finish = (answered: boolean): void => {
      socket.destroy();
      resolve(answered);
    };
    socket.setTimeout(CONNECT_TIMEOUT_MS, () => {
      finish(false);
    });
    socket.once("connect", () => {
      finish(true);
    });
    socket.once("error", () => {
      finish(false);
    });
  });
}

export async function isPortInUse(port: number): Promise<boolean> {
  const answers = await Promise.all(
    LOOPBACK_HOSTS.map((host) => answersOn(port, host)),
  );
  return answers.some(Boolean);
}

export async function portsInUse(
  ports: readonly number[],
): Promise<readonly number[]> {
  const checks = await Promise.all(
    ports.map(async (port) => ({ port, busy: await isPortInUse(port) })),
  );
  return checks.filter((check) => check.busy).map((check) => check.port);
}

export function busyPortsMessage(
  busy: readonly number[],
  names: ReadonlyMap<number, string>,
): string {
  const described = busy.map(
    (port) => `${String(port)} (${names.get(port) ?? "unknown"})`,
  );
  return `Port ${described.join(" and port ")} ${busy.length === 1 ? "is" : "are"} already in use. Stop the program that uses ${busy.length === 1 ? "it" : "them"} (for example an "npm run dev" left open in another window), then start the preview again.`;
}
