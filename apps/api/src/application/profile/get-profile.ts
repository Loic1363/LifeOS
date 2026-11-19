import type { Clock } from "../clock.js";
import type { ProfileRepository } from "./profile-repository.js";
import { type ProfileView, loadProfileView } from "./profile-view.js";

export class GetProfile {
  constructor(
    private readonly profile: ProfileRepository,
    private readonly clock: Clock,
  ) {}

  execute(): Promise<ProfileView> {
    return loadProfileView(this.profile, this.clock);
  }
}
