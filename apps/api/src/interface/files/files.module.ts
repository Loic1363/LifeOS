import { Logger, Module } from "@nestjs/common";
import { CLOCK, type Clock } from "../../application/clock.js";
import { BrowseFiles } from "../../application/files/browse-files.js";
import { ChangeFiles } from "../../application/files/change-files.js";
import type { EntryMoveObserver } from "../../application/files/entry-moves.js";
import {
  FILE_STORE,
  type FileStore,
} from "../../application/files/file-store.js";
import {
  FILES_LOCK_REPOSITORY,
  type FilesLockRepository,
  PASSWORD_HASHER,
  PAUSE,
  type PasswordHasher,
  type Pause,
  RANDOM_IDS,
  type RandomIds,
  SESSION_TOKENS,
  type SessionTokens,
} from "../../application/files/files-lock-ports.js";
import { FilesLock } from "../../application/files/files-lock.js";
import { GetThumbnail } from "../../application/files/get-thumbnail.js";
import { ManageQuickAccess } from "../../application/files/manage-quick-access.js";
import { ManageTrash } from "../../application/files/manage-trash.js";
import {
  QUICK_ACCESS_REPOSITORY,
  type QuickAccessRepository,
} from "../../application/files/quick-access-repository.js";
import {
  THUMBNAILER,
  THUMBNAIL_CACHE,
  type ThumbnailCache,
  type Thumbnailer,
} from "../../application/files/thumbnails.js";
import { FolderThumbnailCache } from "../../infrastructure/files/folder-thumbnail-cache.js";
import { NodeFileStore } from "../../infrastructure/files/node-file-store.js";
import {
  CryptoRandomIds,
  RandomSessionTokens,
} from "../../infrastructure/files/random-session-tokens.js";
import { ScryptPasswordHasher } from "../../infrastructure/files/scrypt-password-hasher.js";
import { SharpThumbnailer } from "../../infrastructure/files/sharp-thumbnailer.js";
import { UnconfiguredFileStore } from "../../infrastructure/files/unconfigured-file-store.js";
import { ClockModule } from "../clock/clock.module.js";
import {
  FILES_CONFIGURATION,
  type FilesConfiguration,
} from "../configuration/files-configuration.js";
import { RepositoryModule } from "../repository/repository.module.js";
import { FilesLockController } from "./files-lock.controller.js";
import { FilesQuickAccessController } from "./files-quick-access.controller.js";
import { FilesSessionGuard } from "./files-session.guard.js";
import { FilesTrashController } from "./files-trash.controller.js";
import { FilesController } from "./files.controller.js";

const logger = new Logger("Files");

function waitFor(milliseconds: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, milliseconds);
  });
}

function createFileStore(
  configuration: FilesConfiguration,
  clock: Clock,
): FileStore {
  if (configuration.fault !== null) {
    logger.error(`Files are not set up: ${configuration.fault}`);
  }
  return configuration.root === null
    ? new UnconfiguredFileStore()
    : new NodeFileStore(configuration.root, clock, {
        callLimitMs: configuration.callLimitMs,
        unreachableWindowMs: configuration.unreachableWindowMs,
        onSlowFinish: (name, durationMs) => {
          logger.warn(
            `Placing the upload "${name}" took ${String(durationMs)} ms`,
          );
        },
      });
}

function pinsFollowingMoves(quickAccess: ManageQuickAccess): EntryMoveObserver {
  return {
    entryMoved: (from, to) =>
      quickAccess.entryMoved(from, to).catch((error: unknown) => {
        const reason = error instanceof Error ? error.name : typeof error;
        logger.warn(`Quick access could not follow a moved folder (${reason})`);
      }),
  };
}

@Module({
  imports: [RepositoryModule, ClockModule],
  controllers: [
    FilesLockController,
    FilesTrashController,
    FilesQuickAccessController,
    FilesController,
  ],
  providers: [
    FilesSessionGuard,
    {
      provide: FILE_STORE,
      useFactory: createFileStore,
      inject: [FILES_CONFIGURATION, CLOCK],
    },
    { provide: THUMBNAILER, useFactory: () => new SharpThumbnailer() },
    {
      provide: THUMBNAIL_CACHE,
      useFactory: (configuration: FilesConfiguration) =>
        new FolderThumbnailCache(
          configuration.cachePath,
          configuration.cacheMaxBytes,
        ),
      inject: [FILES_CONFIGURATION],
    },
    { provide: PASSWORD_HASHER, useFactory: () => new ScryptPasswordHasher() },
    { provide: SESSION_TOKENS, useFactory: () => new RandomSessionTokens() },
    { provide: RANDOM_IDS, useFactory: () => new CryptoRandomIds() },
    { provide: PAUSE, useValue: waitFor },
    {
      provide: BrowseFiles,
      useFactory: (
        store: FileStore,
        clock: Clock,
        configuration: FilesConfiguration,
      ) => new BrowseFiles(store, clock, configuration.limits),
      inject: [FILE_STORE, CLOCK, FILES_CONFIGURATION],
    },
    {
      provide: ChangeFiles,
      useFactory: (
        store: FileStore,
        clock: Clock,
        ids: RandomIds,
        configuration: FilesConfiguration,
        quickAccess: ManageQuickAccess,
      ) =>
        new ChangeFiles(
          store,
          clock,
          ids,
          configuration.limits,
          pinsFollowingMoves(quickAccess),
        ),
      inject: [
        FILE_STORE,
        CLOCK,
        RANDOM_IDS,
        FILES_CONFIGURATION,
        ManageQuickAccess,
      ],
    },
    {
      provide: ManageQuickAccess,
      useFactory: (store: FileStore, repository: QuickAccessRepository) =>
        new ManageQuickAccess(store, repository),
      inject: [FILE_STORE, QUICK_ACCESS_REPOSITORY],
    },
    {
      provide: ManageTrash,
      useFactory: (
        store: FileStore,
        clock: Clock,
        ids: RandomIds,
        configuration: FilesConfiguration,
      ) =>
        new ManageTrash(store, clock, ids, configuration.limits, (message) => {
          logger.warn(message);
        }),
      inject: [FILE_STORE, CLOCK, RANDOM_IDS, FILES_CONFIGURATION],
    },
    {
      provide: GetThumbnail,
      useFactory: (
        store: FileStore,
        thumbnailer: Thumbnailer,
        cache: ThumbnailCache,
        configuration: FilesConfiguration,
      ) => new GetThumbnail(store, thumbnailer, cache, configuration.limits),
      inject: [FILE_STORE, THUMBNAILER, THUMBNAIL_CACHE, FILES_CONFIGURATION],
    },
    {
      provide: FilesLock,
      useFactory: (
        repository: FilesLockRepository,
        hasher: PasswordHasher,
        tokens: SessionTokens,
        clock: Clock,
        pause: Pause,
        configuration: FilesConfiguration,
      ) =>
        new FilesLock(
          repository,
          hasher,
          tokens,
          clock,
          pause,
          configuration.root !== null,
        ),
      inject: [
        FILES_LOCK_REPOSITORY,
        PASSWORD_HASHER,
        SESSION_TOKENS,
        CLOCK,
        PAUSE,
        FILES_CONFIGURATION,
      ],
    },
  ],
  exports: [FilesLock],
})
export class FilesModule {}
