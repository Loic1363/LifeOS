import {
  type FreshStartResponse,
  type Operation,
  type ResetInput,
  type UndoResetInput,
  freshStartResponseSchema,
  undoResetResponseSchema,
} from "@lifeos/contracts";
import { jsonBody, requestJson } from "../http/request";

const FRESH_START = "/fresh-start";

export function fetchFreshStart(): Promise<FreshStartResponse> {
  return requestJson(freshStartResponseSchema, FRESH_START);
}

export function postReset(input: ResetInput): Promise<FreshStartResponse> {
  return requestJson(
    freshStartResponseSchema,
    `${FRESH_START}/reset`,
    jsonBody("POST", input),
  );
}

export function postUndoReset(input: UndoResetInput): Promise<Operation> {
  return requestJson(
    undoResetResponseSchema,
    `${FRESH_START}/undo`,
    jsonBody("POST", input),
  );
}
