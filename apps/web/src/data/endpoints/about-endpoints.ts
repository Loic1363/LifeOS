import { aboutResponseSchema, type AboutResponse } from "@lifeos/contracts";
import { requestJson } from "../http/request";

export function fetchAbout(): Promise<AboutResponse> {
  return requestJson(aboutResponseSchema, "/about");
}
