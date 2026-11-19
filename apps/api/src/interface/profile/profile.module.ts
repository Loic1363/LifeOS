import { Module } from "@nestjs/common";
import { CLOCK, type Clock } from "../../application/clock.js";
import { ChangeProfile } from "../../application/profile/change-profile.js";
import { ChangeProfilePhoto } from "../../application/profile/change-profile-photo.js";
import { GetProfile } from "../../application/profile/get-profile.js";
import { GetProfilePhoto } from "../../application/profile/get-profile-photo.js";
import {
  PROFILE_REPOSITORY,
  type ProfileRepository,
} from "../../application/profile/profile-repository.js";
import { RemoveProfilePhoto } from "../../application/profile/remove-profile-photo.js";
import { ClockModule } from "../clock/clock.module.js";
import { RepositoryModule } from "../repository/repository.module.js";
import { ProfileController } from "./profile.controller.js";

const PROFILE_AND_CLOCK = [PROFILE_REPOSITORY, CLOCK];

@Module({
  imports: [RepositoryModule, ClockModule],
  controllers: [ProfileController],
  providers: [
    {
      provide: GetProfile,
      useFactory: (profile: ProfileRepository, clock: Clock) =>
        new GetProfile(profile, clock),
      inject: PROFILE_AND_CLOCK,
    },
    {
      provide: ChangeProfile,
      useFactory: (profile: ProfileRepository, clock: Clock) =>
        new ChangeProfile(profile, clock),
      inject: PROFILE_AND_CLOCK,
    },
    {
      provide: ChangeProfilePhoto,
      useFactory: (profile: ProfileRepository, clock: Clock) =>
        new ChangeProfilePhoto(profile, clock),
      inject: PROFILE_AND_CLOCK,
    },
    {
      provide: RemoveProfilePhoto,
      useFactory: (profile: ProfileRepository, clock: Clock) =>
        new RemoveProfilePhoto(profile, clock),
      inject: PROFILE_AND_CLOCK,
    },
    {
      provide: GetProfilePhoto,
      useFactory: (profile: ProfileRepository) => new GetProfilePhoto(profile),
      inject: [PROFILE_REPOSITORY],
    },
  ],
})
export class ProfileModule {}
