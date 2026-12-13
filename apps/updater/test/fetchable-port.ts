import type { Server as HttpServer } from "node:http";
import { createServer, type AddressInfo, type Server } from "node:net";

const PORTS_FETCH_REFUSES: ReadonlySet<number> = new Set([
  1, 7, 9, 11, 13, 15, 17, 19, 20, 21, 22, 23, 25, 37, 42, 43, 53, 69, 77, 79,
  87, 95, 101, 102, 103, 104, 109, 110, 111, 113, 115, 117, 119, 123, 135, 137,
  139, 143, 161, 179, 389, 427, 465, 512, 513, 514, 515, 526, 530, 531, 532,
  540, 548, 554, 556, 563, 587, 601, 636, 989, 990, 993, 995, 1719, 1720, 1723,
  2049, 3659, 4045, 4190, 5060, 5061, 6000, 6566, 6665, 6666, 6667, 6668, 6669,
  6679, 6697, 10080,
]);

const MOST_ATTEMPTS = 50;
const HOST = "127.0.0.1";

export function fetchRefusesPort(port: number): boolean {
  return PORTS_FETCH_REFUSES.has(port);
}

export async function listenOnFetchablePort(
  server: HttpServer,
  refuses: (port: number) => boolean = fetchRefusesPort,
): Promise<number> {
  const placeholders: Server[] = [];
  try {
    for (let attempt = 1; attempt <= MOST_ATTEMPTS; attempt += 1) {
      const port = await listenOnAnyPort(server);
      if (!refuses(port)) {
        return port;
      }
      await closed(server);
      placeholders.push(await occupied(port));
    }
    throw new Error(
      `No port that fetch accepts after ${String(MOST_ATTEMPTS)} attempts`,
    );
  } finally {
    await Promise.all(placeholders.map(closed));
  }
}

async function listenOnAnyPort(server: HttpServer): Promise<number> {
  await new Promise<void>((resolve) => server.listen(0, HOST, resolve));
  return (server.address() as AddressInfo).port;
}

function occupied(port: number): Promise<Server> {
  const placeholder = createServer();
  return new Promise((resolve) => {
    const settle = () => {
      resolve(placeholder);
    };
    placeholder.once("error", settle);
    placeholder.listen(port, HOST, settle);
  });
}

function closed(server: Server | HttpServer): Promise<void> {
  return new Promise((resolve) => {
    if (!server.listening) {
      resolve();
      return;
    }
    server.close(() => {
      resolve();
    });
  });
}
