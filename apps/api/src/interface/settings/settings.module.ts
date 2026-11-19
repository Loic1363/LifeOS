import { Module } from "@nestjs/common";
import { ChangeSettings } from "../../application/settings/change-settings.js";
import { GetSettings } from "../../application/settings/get-settings.js";
import {
  SETTINGS_REPOSITORY,
  type SettingsRepository,
} from "../../application/settings/settings-repository.js";
import { RepositoryModule } from "../repository/repository.module.js";
import { SettingsController } from "./settings.controller.js";

@Module({
  imports: [RepositoryModule],
  controllers: [SettingsController],
  providers: [
    {
      provide: GetSettings,
      useFactory: (settings: SettingsRepository) => new GetSettings(settings),
      inject: [SETTINGS_REPOSITORY],
    },
    {
      provide: ChangeSettings,
      useFactory: (settings: SettingsRepository) =>
        new ChangeSettings(settings),
      inject: [SETTINGS_REPOSITORY],
    },
  ],
})
export class SettingsModule {}
