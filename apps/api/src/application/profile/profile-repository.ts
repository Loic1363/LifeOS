import type { Profile } from "../../domain/profile/profile.js";

export interface ProfileRecord extends Profile {
  readonly photoId: number | null;
}

export interface ProfilePhoto {
  readonly mediaType: string;
  readonly content: Uint8Array;
}

export interface ProfileRepository {
  load(): Promise<ProfileRecord>;
  save(profile: Profile): Promise<void>;
  replacePhoto(photo: ProfilePhoto): Promise<void>;
  removePhoto(): Promise<void>;
  findPhoto(id: number): Promise<ProfilePhoto | null>;
}

export const PROFILE_REPOSITORY = Symbol("ProfileRepository");
