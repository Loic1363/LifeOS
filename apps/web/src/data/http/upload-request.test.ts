import { filesEntrySchema } from "@lifeos/contracts";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  fileEntry,
  FakeUploads,
  fakeXmlHttpRequestOf,
} from "../../../test/fake-files-api";
import {
  ApiError,
  ApiUnreachableError,
  ContractMismatchError,
} from "./api-error";
import {
  isUploadCancelled,
  type UploadProgress,
  uploadWithProgress,
} from "./upload-request";

const PATH = "/files/content?name=a.bin";
const CONTENT = new Blob(["0123456789"]);

interface Sent {
  url: string;
  method: string | undefined;
  body: unknown;
}

function install(answer: () => Response): {
  uploads: FakeUploads;
  sent: Sent[];
} {
  const uploads = new FakeUploads();
  const sent: Sent[] = [];
  vi.stubGlobal(
    "XMLHttpRequest",
    fakeXmlHttpRequestOf((url, init) => {
      sent.push({ url, method: init.method, body: init.body });
      return Promise.resolve(answer());
    }, uploads),
  );
  return { uploads, sent };
}

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status });
}

function upload(onProgress: (progress: UploadProgress) => void = vi.fn()) {
  return uploadWithProgress(
    filesEntrySchema,
    PATH,
    CONTENT,
    "application/octet-stream",
    onProgress,
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("uploadWithProgress", () => {
  it("sends the content with PUT under the API and answers the parsed entry", async () => {
    const { sent } = install(() => json(201, fileEntry("a.bin", 10)));

    await expect(upload().done).resolves.toEqual(fileEntry("a.bin", 10));
    expect(sent).toEqual([
      { url: `/api${PATH}`, method: "PUT", body: CONTENT },
    ]);
  });

  it("reports how much was sent while it travels", async () => {
    const { uploads } = install(() => json(201, fileEntry("a.bin", 10)));
    uploads.hold = true;
    const progress: UploadProgress[] = [];
    const handle = upload((step) => progress.push(step));

    uploads.held[0]?.progress(4);
    await uploads.held[0]?.finish();
    await handle.done;

    expect(progress).toEqual([
      { sentBytes: 4, totalBytes: 10 },
      { sentBytes: 10, totalBytes: 10 },
    ]);
  });

  it("turns a refusal of the API into its error", async () => {
    install(() =>
      json(413, {
        error: { code: "too_large", message: "Too large", issues: [] },
      }),
    );

    const failure = await upload().done.catch((error: unknown) => error);

    expect(failure).toBeInstanceOf(ApiError);
    expect(failure).toMatchObject({ status: 413, code: "too_large" });
  });

  it("refuses an answer that does not match the contract", async () => {
    install(() => json(201, { name: "a.bin" }));

    await expect(upload().done).rejects.toBeInstanceOf(ContractMismatchError);
  });

  it("says the API was unreachable when the connection breaks", async () => {
    const { uploads } = install(() => json(201, fileEntry("a.bin", 10)));
    uploads.hold = true;
    const handle = upload();

    uploads.held[0]?.fail();

    await expect(handle.done).rejects.toBeInstanceOf(ApiUnreachableError);
  });

  it("stops when it is cancelled, which is not a failure", async () => {
    const { uploads, sent } = install(() => json(201, fileEntry("a.bin", 10)));
    uploads.hold = true;
    const handle = upload();

    handle.cancel();
    const failure = await handle.done.catch((error: unknown) => error);
    await uploads.held[0]?.finish();

    expect(isUploadCancelled(failure)).toBe(true);
    expect(isUploadCancelled(new Error("other"))).toBe(false);
    expect(sent).toEqual([]);
  });
});
