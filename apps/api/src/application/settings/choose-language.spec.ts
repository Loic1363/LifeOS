import { describe, expect, it } from "vitest";
import { FakeSettingsRepository } from "../../../test/fake-settings-repository.js";
import { DEFAULT_SETTINGS } from "../../domain/settings/settings.js";
import { ChooseLanguage } from "./choose-language.js";

const inFrench = new ChooseLanguage(
  new FakeSettingsRepository({ ...DEFAULT_SETTINGS, language: "fr" }),
);

describe("ChooseLanguage", () => {
  it("is the stored language when the request names none", async () => {
    expect(await inFrench.execute()).toBe("fr");
    expect(
      await new ChooseLanguage(new FakeSettingsRepository()).execute(),
    ).toBe("en");
  });

  it("is the language of the request when it names one", async () => {
    expect(await inFrench.execute("en")).toBe("en");
  });
});
