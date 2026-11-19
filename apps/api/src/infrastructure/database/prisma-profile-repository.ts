import type {
  ProfilePhoto,
  ProfileRecord,
  ProfileRepository,
} from "../../application/profile/profile-repository.js";
import { INITIAL_PROFILE, type Profile } from "../../domain/profile/profile.js";
import { fromDateColumn, toDateColumn } from "./calendar-date-column.js";
import type { PrismaClient } from "./generated/prisma/client.js";

export const PROFILE_ROW_ID = 1;

interface ProfileRow {
  readonly displayName: string;
  readonly birthDate: Date | null;
  readonly heightCm: number | null;
  readonly photoId: number | null;
}

function toProfileRecord(row: ProfileRow): ProfileRecord {
  return {
    displayName: row.displayName,
    birthDate: row.birthDate === null ? null : fromDateColumn(row.birthDate),
    heightCm: row.heightCm,
    photoId: row.photoId,
  };
}

function profileColumns(profile: Profile) {
  return {
    displayName: profile.displayName,
    birthDate:
      profile.birthDate === null ? null : toDateColumn(profile.birthDate),
    heightCm: profile.heightCm,
  };
}

export class PrismaProfileRepository implements ProfileRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async load(): Promise<ProfileRecord> {
    const row = await this.prisma.profile.findUnique({
      where: { id: PROFILE_ROW_ID },
    });
    return row === null
      ? { ...INITIAL_PROFILE, photoId: null }
      : toProfileRecord(row);
  }

  async save(profile: Profile): Promise<void> {
    const columns = profileColumns(profile);
    await this.prisma.profile.upsert({
      where: { id: PROFILE_ROW_ID },
      create: { id: PROFILE_ROW_ID, ...columns },
      update: columns,
    });
  }

  async replacePhoto(photo: ProfilePhoto): Promise<void> {
    await this.prisma.$transaction(async (transaction) => {
      const current = await transaction.profile.findUnique({
        where: { id: PROFILE_ROW_ID },
        select: { photoId: true },
      });
      const stored = await transaction.profilePhoto.create({
        data: {
          mediaType: photo.mediaType,
          content: new Uint8Array(photo.content),
        },
      });
      await transaction.profile.upsert({
        where: { id: PROFILE_ROW_ID },
        create: {
          id: PROFILE_ROW_ID,
          ...profileColumns(INITIAL_PROFILE),
          photoId: stored.id,
        },
        update: { photoId: stored.id },
      });
      const previousId = current?.photoId ?? null;
      if (previousId !== null) {
        await transaction.profilePhoto.delete({ where: { id: previousId } });
      }
    });
  }

  async removePhoto(): Promise<void> {
    await this.prisma.profilePhoto.deleteMany();
  }

  async findPhoto(id: number): Promise<ProfilePhoto | null> {
    const row = await this.prisma.profilePhoto.findUnique({ where: { id } });
    return row === null
      ? null
      : { mediaType: row.mediaType, content: row.content };
  }
}
