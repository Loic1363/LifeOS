import type { IncomingMessage } from "node:http";
import {
  type ClientDevice,
  clientDeviceOf,
  type TrustedProxies,
} from "../../domain/files/client-device.js";
import { sessionTokenOf } from "./session-cookie.js";

const FORWARDED_FOR_HEADER = "x-forwarded-for";

function singleHeader(
  value: string | string[] | undefined,
): string | undefined {
  return Array.isArray(value) ? value.join(",") : value;
}

export function deviceOf(
  request: IncomingMessage,
  trusted: TrustedProxies,
): ClientDevice {
  return clientDeviceOf(
    request.socket.remoteAddress,
    singleHeader(request.headers[FORWARDED_FOR_HEADER]),
    trusted,
  );
}

export function tokenOf(request: IncomingMessage): string | null {
  return sessionTokenOf(request.headers.cookie);
}
