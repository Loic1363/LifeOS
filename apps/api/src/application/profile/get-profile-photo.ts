import type { ProfilePhoto, ProfileRepository } from "./profile-repository.js";

export class GetProfilePhoto {
  constructor(private readonly profile: ProfileRepository) {}

  execute(id: number): Promise<ProfilePhoto | null> {
    return this.profile.findPhoto(id);
  }
}
