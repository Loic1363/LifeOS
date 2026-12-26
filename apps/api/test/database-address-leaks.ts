import { inspect } from "node:util";
import { expect } from "vitest";

export const LEAKY_PASSWORD = "leaky-secret-0083";
export const NAMELESS_ADDRESS = `postgresql://lifeos:${LEAKY_PASSWORD}@127.0.0.1:5432`;
export const BAD_PORT_ADDRESS = `postgresql://lifeos:${LEAKY_PASSWORD}@127.0.0.1:99999/lifeos`;

function thrownBy(action: () => unknown): unknown {
  try {
    action();
  } catch (thrown) {
    return thrown;
  }
  throw new Error("The action did not throw");
}

export function addressFreeFailureOf(
  action: () => unknown,
  address: string,
): Error {
  const error = thrownBy(action);
  if (!(error instanceof Error)) {
    throw new Error("The action threw something that is not an Error");
  }
  const shown = `${error.message}\n${inspect(error, { depth: null, showHidden: true })}`;
  expect(shown).not.toContain(LEAKY_PASSWORD);
  expect(shown).not.toContain(address);
  expect(error.cause).toBeUndefined();
  expect(Object.hasOwn(error, "input")).toBe(false);
  return error;
}
