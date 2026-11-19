import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FakeApi } from "../../../test/fake-api";
import { createDataClient, DataProvider } from "../../data";
import { ImageFileError, UNREADABLE_IMAGE } from "../images/shrink-image";
import { PHOTO_NOT_CHANGED } from "./ProfilePanel";
import { ProfilePanelProvider, useOpenProfile } from "./ProfilePanelProvider";
import type { PhotoSquarer } from "./square-photo";

let api: FakeApi;

function OpenButton(): ReactElement {
  return (
    <button type="button" onClick={useOpenProfile()}>
      Open profile
    </button>
  );
}

async function renderPanel(squareImage: PhotoSquarer): Promise<HTMLElement> {
  render(
    <DataProvider client={createDataClient({ retries: 0 })}>
      <ProfilePanelProvider
        autosaveDelayMilliseconds={0}
        squareImage={squareImage}
      >
        <OpenButton />
      </ProfilePanelProvider>
    </DataProvider>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Open profile" }));
  const panel = await screen.findByRole("dialog", { name: "Profile" });
  await within(panel).findByLabelText("Display name");
  return panel;
}

function choose(panel: HTMLElement, file: File): void {
  fireEvent.change(within(panel).getByLabelText("Photo file"), {
    target: { files: [file] },
  });
}

const picture = (name: string, type = "image/jpeg"): File =>
  new File([new Uint8Array(2048)], name, { type });

beforeEach(() => {
  api = new FakeApi("2026-11-18");
  api.install();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("the photo of the profile panel", () => {
  it("shows the initial and offers an upload while there is no photo", async () => {
    const panel = await renderPanel(vi.fn());
    const photo = within(panel).getByRole("region", { name: "Photo" });

    expect(photo.querySelector("img")).toBeNull();
    expect(photo).toHaveTextContent("L");
    expect(
      within(photo).getByRole("button", { name: "Upload a photo" }),
    ).toBeInTheDocument();
    expect(
      within(photo).queryByRole("button", { name: "Remove photo" }),
    ).toBeNull();
    expect(within(panel).getByLabelText("Photo file")).toHaveAttribute(
      "accept",
      "image/jpeg,image/png,image/webp",
    );
  });

  it("sends the cropped square, not the chosen file, and shows the stored photo", async () => {
    const square = new Blob([new Uint8Array(512)], { type: "image/jpeg" });
    const squareImage = vi.fn<PhotoSquarer>(() => Promise.resolve(square));
    const panel = await renderPanel(squareImage);
    const chosen = picture("holiday.jpg");

    choose(panel, chosen);

    await waitFor(() => {
      expect(api.photoUploads).toHaveLength(1);
    });
    expect(squareImage).toHaveBeenCalledExactlyOnceWith(chosen);
    expect(api.photoUploads[0]).toBe(square);
    const shown = await within(panel).findByRole("img", { name: "Your photo" });
    expect(shown).toHaveAttribute("src", "/api/profile/photos/1");
    expect(
      within(panel).getByRole("button", { name: "Change photo" }),
    ).toBeInTheDocument();
  });

  it("removes the photo", async () => {
    api.profile = { ...api.profile, photoUrl: "/api/profile/photos/4" };
    const panel = await renderPanel(vi.fn());

    fireEvent.click(
      await within(panel).findByRole("button", { name: "Remove photo" }),
    );

    await waitFor(() => {
      expect(api.profile.photoUrl).toBeNull();
    });
    expect(api.requestsTo("DELETE", "/api/profile/photo")).toHaveLength(1);
    expect(
      await within(panel).findByRole("button", { name: "Upload a photo" }),
    ).toBeInTheDocument();
  });

  it("says why a file cannot be used and sends nothing", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const panel = await renderPanel(() =>
      Promise.reject(new ImageFileError(UNREADABLE_IMAGE)),
    );

    choose(panel, picture("notes.txt", "text/plain"));

    expect(await within(panel).findByRole("alert")).toHaveTextContent(
      UNREADABLE_IMAGE,
    );
    expect(api.photoUploads).toHaveLength(0);
  });

  it("says when the server refuses the photo", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const panel = await renderPanel(() =>
      Promise.resolve("not a picture" as unknown as Blob),
    );

    choose(panel, picture("portrait.png", "image/png"));

    expect(await within(panel).findByRole("alert")).toHaveTextContent(
      PHOTO_NOT_CHANGED,
    );
  });

  it("saves an edit by itself, without Done", async () => {
    const panel = await renderPanel(vi.fn());

    fireEvent.change(within(panel).getByLabelText("Height"), {
      target: { value: "183" },
    });

    await waitFor(() => {
      expect(api.profile.heightCm).toBe(183);
    });
    expect(await within(panel).findByText("Saved")).toBeInTheDocument();
  });

  it("shows a refusal of the server on its field", async () => {
    const panel = await renderPanel(vi.fn());
    vi.stubGlobal("fetch", () =>
      Promise.resolve(
        new Response(
          JSON.stringify({
            error: {
              code: "validation_failed",
              message: "The request is invalid",
              issues: [
                { path: "birthDate", message: "must not be in the future" },
              ],
            },
          }),
          { status: 400, headers: { "Content-Type": "application/json" } },
        ),
      ),
    );

    fireEvent.change(within(panel).getByLabelText("Birth date"), {
      target: { value: "2020-01-01" },
    });

    expect(
      await within(panel).findByText("must not be in the future"),
    ).toBeInTheDocument();
  });
});
