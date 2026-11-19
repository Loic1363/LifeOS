export interface ClientDevice {
  readonly address: string;
  readonly loopback: boolean;
}

export const UNKNOWN_ADDRESS = "unknown";

const MAPPED_IPV4_PREFIX = "::ffff:";
const ADDRESS_SHAPE = /^[0-9a-f:.]{2,45}$/;
const IPV4_LOOPBACK = /^127(\.\d{1,3}){3}$/;
const IPV6_LOOPBACK = "::1";

function normalizedAddress(text: string | undefined): string {
  const trimmed = (text ?? "").trim().toLowerCase();
  const withoutZone = trimmed.split("%")[0] ?? "";
  const address = withoutZone.startsWith(MAPPED_IPV4_PREFIX)
    ? withoutZone.slice(MAPPED_IPV4_PREFIX.length)
    : withoutZone;
  return ADDRESS_SHAPE.test(address) ? address : UNKNOWN_ADDRESS;
}

export function isLoopbackAddress(address: string): boolean {
  return address === IPV6_LOOPBACK || IPV4_LOOPBACK.test(address);
}

function lastForwardedAddress(forwardedFor: string | undefined): string | null {
  const last = (forwardedFor ?? "").split(",").at(-1)?.trim() ?? "";
  return last === "" ? null : normalizedAddress(last);
}

export function clientDeviceOf(
  socketAddress: string | undefined,
  forwardedFor: string | undefined,
): ClientDevice {
  const peer = normalizedAddress(socketAddress);
  const forwarded = isLoopbackAddress(peer)
    ? lastForwardedAddress(forwardedFor)
    : null;
  const address = forwarded ?? peer;
  return { address, loopback: isLoopbackAddress(address) };
}
