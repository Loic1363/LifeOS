import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AppProviders } from "../../test/app-providers";
import { FakeApi } from "../../test/fake-api";
import { FILES_PASSWORD } from "../../test/fake-files-api";
import { createDataClient } from "../data";
import {
  EMPTY_PASSWORD_DRAFT,
  passwordDraftErrors,
  passwordInputOf,
} from "../features/settings/files-password-draft";
import { appRoutes } from "./routes";
import { englishWording } from "../style";

let api: FakeApi;

async function filesSection(): Promise<HTMLElement> {
  render(
    <AppProviders client={createDataClient({ retries: 0 })}>
      <RouterProvider
        router={createMemoryRouter(appRoutes, {
          initialEntries: ["/settings"],
        })}
      />
    </AppProviders>,
  );
  const section = await screen.findByRole("region", { name: "Files" });
  await within(section).findByText("Drive");
  return section;
}

function rowsOf(region: HTMLElement): string[][] {
  return [...region.querySelectorAll("dl > div")].map((row) => [
    row.querySelector("dt")?.textContent ?? "",
    row.querySelector("dd")?.textContent ?? "",
  ]);
}

function type(section: HTMLElement, label: string, value: string): void {
  fireEvent.change(within(section).getByLabelText(label), {
    target: { value },
  });
}

beforeEach(() => {
  api = new FakeApi("2026-11-19");
  api.install();
  window.localStorage.clear();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("a password being typed", () => {
  const draft = {
    current: "old one",
    next: "new password",
    repeat: "new password",
  };

  it("is sent with the current one when a password exists, alone otherwise", () => {
    expect(passwordInputOf(draft, true)).toEqual({
      currentPassword: "old one",
      newPassword: "new password",
    });
    expect(passwordInputOf(draft, false)).toEqual({
      currentPassword: null,
      newPassword: "new password",
    });
  });

  it("needs eight characters, twice the same, and the current one to change it", () => {
    expect(passwordDraftErrors(draft, true, englishWording)).toEqual({});
    expect(
      passwordDraftErrors(EMPTY_PASSWORD_DRAFT, true, englishWording),
    ).toEqual({
      current: "Enter the current password",
      next: "At least 8 characters",
    });
    expect(
      passwordDraftErrors(
        { ...draft, repeat: "new passwore" },
        false,
        englishWording,
      ),
    ).toEqual({ repeat: "The two passwords differ" });
    expect(
      passwordDraftErrors(
        { current: "", next: "a".repeat(201), repeat: "a".repeat(201) },
        false,
        englishWording,
      ),
    ).toEqual({ next: "At most 200 characters" });
  });
});

describe('the "Files" section of Settings', () => {
  it("sets the first password on the computer running LifeOS", async () => {
    api.files.password = null;
    const section = await filesSection();

    expect(rowsOf(section)).toEqual([
      ["Drive", "Set up on the server"],
      ["Password", "Not set"],
      ["Session", "Locked"],
    ]);
    expect(within(section).queryByLabelText("Current password")).toBeNull();
    type(section, "New password", "correct horse");
    type(section, "New password again", "correct horse");
    fireEvent.click(
      within(section).getByRole("button", { name: "Set password" }),
    );

    expect(await within(section).findByRole("status")).toHaveTextContent(
      "Password saved. Files are now locked on every device.",
    );
    expect(api.files.password).toBe("correct horse");
    expect(api.requestsTo("PUT", "/api/files-lock/password")[0]?.body).toEqual({
      currentPassword: null,
      newPassword: "correct horse",
    });
    await waitFor(() => {
      expect(rowsOf(section)[1]).toEqual(["Password", "Set"]);
    });
    expect(within(section).getByLabelText("New password")).toHaveValue("");
    expect(
      within(section).getByRole("button", { name: "Change password" }),
    ).toBeInTheDocument();
  });

  it("offers no first password from another device", async () => {
    api.files.password = null;
    api.files.local = false;
    const section = await filesSection();

    expect(
      within(section).getByText(
        "Set the Files password on the computer running LifeOS, or with npm run files:reset-password.",
      ),
    ).toBeInTheDocument();
    expect(within(section).queryByLabelText("New password")).toBeNull();
    expect(within(section).queryByRole("button")).toBeNull();
  });

  it("changes the password with the current one, from any device", async () => {
    api.files.local = false;
    api.files.unlocked = true;
    const section = await filesSection();

    expect(rowsOf(section)[2]).toEqual(["Session", "Unlocked on this browser"]);
    type(section, "Current password", FILES_PASSWORD);
    type(section, "New password", "another password");
    type(section, "New password again", "another password");
    fireEvent.keyDown(within(section).getByLabelText("New password again"), {
      key: "Enter",
    });

    await waitFor(() => {
      expect(api.files.password).toBe("another password");
    });
    await waitFor(() => {
      expect(rowsOf(section)[2]).toEqual(["Session", "Locked"]);
    });
  });

  it("refuses a wrong current password and keeps what was typed", async () => {
    const section = await filesSection();

    type(section, "Current password", "not this one");
    type(section, "New password", "another password");
    type(section, "New password again", "another password");
    fireEvent.click(
      within(section).getByRole("button", { name: "Change password" }),
    );

    expect(await within(section).findByRole("alert")).toHaveTextContent(
      "Wrong current password",
    );
    expect(api.files.password).toBe(FILES_PASSWORD);
    expect(within(section).getByLabelText("New password")).toHaveValue(
      "another password",
    );
  });

  it("holds back a short password and two that differ, without a request", async () => {
    const section = await filesSection();

    type(section, "Current password", FILES_PASSWORD);
    type(section, "New password", "short");
    type(section, "New password again", "shorter");
    fireEvent.click(
      within(section).getByRole("button", { name: "Change password" }),
    );

    expect(
      within(section)
        .getAllByRole("alert")
        .map((alert) => alert.textContent),
    ).toEqual(["At least 8 characters", "The two passwords differ"]);
    expect(api.requestsTo("PUT", "/api/files-lock/password")).toEqual([]);
  });

  it("says how long to wait after too many wrong passwords", async () => {
    api.files.retryAfterSeconds = 30;
    const section = await filesSection();

    type(section, "Current password", FILES_PASSWORD);
    type(section, "New password", "another password");
    type(section, "New password again", "another password");
    fireEvent.click(
      within(section).getByRole("button", { name: "Change password" }),
    );

    expect(await within(section).findByRole("alert")).toHaveTextContent(
      "Too many wrong passwords. Try again in 30 s.",
    );
  });

  it("says when the drive is not set up on the server", async () => {
    api.files.configured = false;
    const section = await filesSection();

    expect(rowsOf(section)[0]).toEqual([
      "Drive",
      "Not set up: no FILES_ROOT on the server",
    ]);
  });
});
