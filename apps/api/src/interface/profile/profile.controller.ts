import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  Inject,
  Param,
  Put,
  StreamableFile,
} from "@nestjs/common";
import type {
  ProfileInput,
  ProfileResponse,
  RecordIdPath,
} from "@lifeos/contracts";
import { ChangeProfile } from "../../application/profile/change-profile.js";
import { ChangeProfilePhoto } from "../../application/profile/change-profile-photo.js";
import { GetProfile } from "../../application/profile/get-profile.js";
import { GetProfilePhoto } from "../../application/profile/get-profile-photo.js";
import { RemoveProfilePhoto } from "../../application/profile/remove-profile-photo.js";
import { found } from "../learning/found.js";
import { COVER_CACHE_CONTROL } from "../learning/learning-day.controller.js";
import {
  profileInputPipe,
  recordIdPathPipe,
} from "../validation/contract-pipes.js";
import { toProfileDraft, toProfileResponse } from "./profile-response.js";

export const PROFILE_PHOTO_CACHE_CONTROL = COVER_CACHE_CONTROL;

@Controller("profile")
export class ProfileController {
  constructor(
    @Inject(GetProfile) private readonly getProfile: GetProfile,
    @Inject(ChangeProfile) private readonly changeProfile: ChangeProfile,
    @Inject(ChangeProfilePhoto)
    private readonly changeProfilePhoto: ChangeProfilePhoto,
    @Inject(RemoveProfilePhoto)
    private readonly removeProfilePhoto: RemoveProfilePhoto,
    @Inject(GetProfilePhoto) private readonly getProfilePhoto: GetProfilePhoto,
  ) {}

  @Get()
  async get(): Promise<ProfileResponse> {
    return toProfileResponse(await this.getProfile.execute());
  }

  @Put()
  async change(
    @Body(profileInputPipe) input: ProfileInput,
  ): Promise<ProfileResponse> {
    return toProfileResponse(
      await this.changeProfile.execute(toProfileDraft(input)),
    );
  }

  @Put("photo")
  async changePhoto(@Body() body: unknown): Promise<ProfileResponse> {
    return toProfileResponse(
      await this.changeProfilePhoto.execute(
        Buffer.isBuffer(body) ? new Uint8Array(body) : new Uint8Array(0),
      ),
    );
  }

  @Delete("photo")
  async removePhoto(): Promise<ProfileResponse> {
    return toProfileResponse(await this.removeProfilePhoto.execute());
  }

  @Get("photos/:id")
  @Header("Cache-Control", PROFILE_PHOTO_CACHE_CONTROL)
  async photo(
    @Param(recordIdPathPipe) path: RecordIdPath,
  ): Promise<StreamableFile> {
    const photo = found(await this.getProfilePhoto.execute(Number(path.id)));
    return new StreamableFile(photo.content, {
      type: photo.mediaType,
      length: photo.content.length,
    });
  }
}
