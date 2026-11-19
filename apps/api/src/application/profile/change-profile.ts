import {
  type ProfileDraft,
  createProfile,
} from "../../domain/profile/profile.js";
import type { Clock } from "../clock.js";
import { today } from "../day-log/day-date.js";
import { InvalidInputError } from "../invalid-input-error.js";
import type { ProfileRepository } from "./profile-repository.js";
import { type ProfileView, loadProfileView } from "./profile-view.js";

export class ChangeProfile {
  constructor(
    private readonly profile: ProfileRepository,
    private readonly clock: Clock,
  ) {}

  async execute(draft: ProfileDraft): Promise<ProfileView> {
    const created = createProfile(draft, today(this.clock));
    if (!created.ok) {
      throw new InvalidInputError(created.issues);
    }
    await this.profile.save(created.value);
    return loadProfileView(this.profile, this.clock);
  }
}
