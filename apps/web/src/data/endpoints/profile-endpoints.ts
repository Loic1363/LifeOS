import {
  profileResponseSchema,
  type ProfileInput,
  type ProfileResponse,
} from "@lifeos/contracts";
import {
  DELETE_REQUEST,
  jsonBody,
  requestJson,
  requestNothing,
} from "../http/request";

const PROFILE = "/profile";
const PROFILE_PHOTO = `${PROFILE}/photo`;

export function fetchProfile(): Promise<ProfileResponse> {
  return requestJson(profileResponseSchema, PROFILE);
}

export function putProfile(input: ProfileInput): Promise<ProfileResponse> {
  return requestJson(profileResponseSchema, PROFILE, jsonBody("PUT", input));
}

export function putProfilePhoto(image: Blob): Promise<void> {
  return requestNothing(PROFILE_PHOTO, {
    method: "PUT",
    headers: { "Content-Type": image.type },
    body: image,
  });
}

export function deleteProfilePhoto(): Promise<void> {
  return requestNothing(PROFILE_PHOTO, DELETE_REQUEST);
}
