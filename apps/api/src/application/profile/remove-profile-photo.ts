import type { Clock } from "../clock.js";
import type { ProfileRepository } from "./profile-repository.js";
import { type ProfileView, loadProfileView } from "./profile-view.js";

export class RemoveProfilePhoto {
  constructor(
    private readonly profile: ProfileRepository,
    private readonly clock: Clock,
  ) {}

  async execute(): Promise<ProfileView> {
    await this.profile.removePhoto();
    return loadProfileView(this.profile, this.clock);
  }
}
