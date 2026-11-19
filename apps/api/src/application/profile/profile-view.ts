import { ageOf } from "../../domain/profile/profile.js";
import type { Clock } from "../clock.js";
import { today } from "../day-log/day-date.js";
import type { ProfileRecord, ProfileRepository } from "./profile-repository.js";

export interface ProfileView extends ProfileRecord {
  readonly age: number | null;
}

export async function loadProfileView(
  profile: Pick<ProfileRepository, "load">,
  clock: Clock,
): Promise<ProfileView> {
  const record = await profile.load();
  return { ...record, age: ageOf(record, today(clock)) };
}
