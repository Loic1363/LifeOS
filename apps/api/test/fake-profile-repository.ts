import type {
  ProfilePhoto,
  ProfileRecord,
  ProfileRepository,
} from "../src/application/profile/profile-repository.js";
import {
  INITIAL_PROFILE,
  type Profile,
} from "../src/domain/profile/profile.js";

export class FakeProfileRepository implements ProfileRepository {
  private readonly photos = new Map<number, ProfilePhoto>();
  private photoId: number | null = null;
  private nextPhotoId = 1;

  constructor(private profile: Profile = INITIAL_PROFILE) {}

  load(): Promise<ProfileRecord> {
    return Promise.resolve({ ...this.profile, photoId: this.photoId });
  }

  save(profile: Profile): Promise<void> {
    this.profile = profile;
    return Promise.resolve();
  }

  replacePhoto(photo: ProfilePhoto): Promise<void> {
    this.photos.clear();
    this.photoId = this.nextPhotoId;
    this.nextPhotoId += 1;
    this.photos.set(this.photoId, photo);
    return Promise.resolve();
  }

  removePhoto(): Promise<void> {
    this.photos.clear();
    this.photoId = null;
    return Promise.resolve();
  }

  findPhoto(id: number): Promise<ProfilePhoto | null> {
    return Promise.resolve(this.photos.get(id) ?? null);
  }

  photoCount(): number {
    return this.photos.size;
  }
}
