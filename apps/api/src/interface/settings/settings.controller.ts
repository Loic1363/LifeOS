import { Body, Controller, Get, Inject, Put } from "@nestjs/common";
import type { SettingsInput, SettingsResponse } from "@lifeos/contracts";
import { ChangeSettings } from "../../application/settings/change-settings.js";
import { GetSettings } from "../../application/settings/get-settings.js";
import { settingsPipe } from "../validation/contract-pipes.js";
import { toSettingsResponse } from "./settings-response.js";

@Controller("settings")
export class SettingsController {
  constructor(
    @Inject(GetSettings) private readonly getSettings: GetSettings,
    @Inject(ChangeSettings) private readonly changeSettings: ChangeSettings,
  ) {}

  @Get()
  async get(): Promise<SettingsResponse> {
    return toSettingsResponse(await this.getSettings.execute());
  }

  @Put()
  async change(
    @Body(settingsPipe) settings: SettingsInput,
  ): Promise<SettingsResponse> {
    return toSettingsResponse(
      await this.changeSettings.execute({
        ...(settings.themeId === undefined
          ? {}
          : { themeId: settings.themeId }),
        ...(settings.styleId === undefined
          ? {}
          : { styleId: settings.styleId }),
        ...(settings.language === undefined
          ? {}
          : { language: settings.language }),
        ...(settings.drinksLayout === undefined
          ? {}
          : { drinksLayout: settings.drinksLayout }),
      }),
    );
  }
}
