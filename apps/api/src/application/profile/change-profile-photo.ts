import { validateProfilePhoto } from "../../domain/profile/profile-photo.js";
import type { Clock } from "../clock.js";
import { InvalidInputError } from "../invalid-input-error.js";
import type { ProfileRepository } from "./profile-repository.js";
import { type ProfileView, loadProfileView } from "./profile-view.js";

export class ChangeProfilePhoto {
  constructor(
    private readonly profile: ProfileRepository,
    private readonly clock: Clock,
  ) {}

  async execute(file: Uint8Array): Promise<ProfileView> {
    const photo = validateProfilePhoto(file);
    if (!photo.ok) {
      throw new InvalidInputError(photo.issues);
    }
    await this.profile.replacePhoto(photo.value);
    return loadProfileView(this.profile, this.clock);
  }
}
