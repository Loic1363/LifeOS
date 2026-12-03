import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { previewSettingsFrom } from "./preview-environment.ts";
import {
  apiHealthUrl,
  binaryOf,
  serviceCommands,
  webUrl,
} from "./preview-services.ts";

const ROOT = fileURLToPath(new URL("../../../../", import.meta.url));
const SETTINGS = previewSettingsFrom({
  DATABASE_URL: "postgresql://lifeos:pw@localhost:5432/lifeos",
  API_PORT: "4000",
});

describe("the preview services", () => {
  const [api, web] = serviceCommands(ROOT, SETTINGS, {
    GARMIN_PERSONAL_API_KEY: "real-key",
  });

  it("run the API in watch mode against lifeos_preview, keeping the launcher lines on screen and without its outbound settings", () => {
    expect(api?.name).toBe("api");
    expect(api?.directory.endsWith("api")).toBe(true);
    expect(api?.args).toEqual(["start", "--watch", "--preserveWatchOutput"]);
    expect(api?.environment["DATABASE_URL"]).toBe(SETTINGS.databaseUrl);
    expect(api?.environment["GARMIN_PERSONAL_API_KEY"]).toBe("");
  });

  it("run the web app on port 5173 only, sending API calls to the preview API", () => {
    expect(web?.name).toBe("web");
    expect(web?.args).toEqual(["--port", "5173", "--strictPort"]);
    expect(web?.environment["API_PORT"]).toBe("4000");
  });

  it("start the installed command line programs of Nest and Vite", () => {
    expect(existsSync(binaryOf("@nestjs/cli", "nest", `${ROOT}apps/api`))).toBe(
      true,
    );
    expect(existsSync(binaryOf("vite", "vite", `${ROOT}apps/web`))).toBe(true);
  });

  it("are checked on their local addresses", () => {
    expect(apiHealthUrl(SETTINGS)).toBe("http://localhost:4000/api/health");
    expect(webUrl(SETTINGS)).toBe("http://localhost:5173");
  });
});
