import "reflect-metadata";
import { Logger } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { AppModule } from "./interface/app.module.js";
import {
  API_CONFIGURATION,
  type ApiConfiguration,
} from "./interface/configuration/api-configuration.js";
import { loadRootEnvironmentFile } from "./interface/configuration/root-environment-file.js";
import { API_PREFIX, configureApp } from "./interface/configure-app.js";

async function bootstrap(): Promise<void> {
  loadRootEnvironmentFile();
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  configureApp(app);
  const configuration = app.get<ApiConfiguration>(API_CONFIGURATION);
  await app.listen(configuration.port);
  Logger.log(
    `LifeOS API listening on http://localhost:${String(configuration.port)}/${API_PREFIX}`,
    "Bootstrap",
  );
}

await bootstrap();
