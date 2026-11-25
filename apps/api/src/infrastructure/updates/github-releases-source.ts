import {
  type PublishedRelease,
  versionOfTag,
} from "../../domain/updates/releases.js";
import {
  type ReleasesReading,
  type ReleasesSource,
  ReleasesUnavailableError,
} from "../../application/updates/updates-ports.js";

export const GITHUB_API_URL = "https://api.github.com";
export const GITHUB_WEB_URL = "https://github.com";
export const RELEASES_PER_PAGE = 50;
export const RELEASES_TIMEOUT_MS = 10_000;
export const NOTES_MAX_LENGTH = 50_000;
export const TITLE_MAX_LENGTH = 200;
const EXPIRY_HEADER = "github-authentication-token-expiration";

interface RawRelease {
  readonly tag_name?: unknown;
  readonly name?: unknown;
  readonly body?: unknown;
  readonly prerelease?: unknown;
  readonly draft?: unknown;
  readonly published_at?: unknown;
}

function textOrEmpty(value: unknown): string {
  return typeof value === "string" ? value : "";
}

export const REPOSITORY_PATTERN = /^[A-Za-z0-9-]{1,39}\/[A-Za-z0-9._-]{1,100}$/;

export type Fetch = typeof fetch;

export function expiryDateOf(header: string | null): string | null {
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(header?.trim() ?? "");
  return match?.[1] ?? null;
}

export function releaseOf(
  raw: unknown,
  repository: string,
): PublishedRelease | null {
  if (typeof raw !== "object" || raw === null) {
    return null;
  }
  const release = raw as RawRelease;
  const tag = textOrEmpty(release.tag_name);
  if (release.draft === true || typeof release.prerelease !== "boolean") {
    return null;
  }
  const version = versionOfTag(tag);
  const publishedAt = new Date(textOrEmpty(release.published_at));
  if (version === null || Number.isNaN(publishedAt.getTime())) {
    return null;
  }
  return {
    version,
    tag,
    title: textOrEmpty(release.name).slice(0, TITLE_MAX_LENGTH),
    publishedAt,
    notes: textOrEmpty(release.body).slice(0, NOTES_MAX_LENGTH),
    prerelease: release.prerelease,
    sourceUrl: `${GITHUB_WEB_URL}/${repository}/blob/${encodeURIComponent(tag)}/`,
  };
}

const REFUSALS: Readonly<Record<number, string>> = {
  401: "GitHub does not accept the token: it may have expired or been revoked.",
  403: "GitHub refused the token: it lacks the read permission on the contents of the repository.",
  404: "GitHub does not show the repository to this token: it must be limited to the LifeOS repository with Contents read-only.",
};

export class GithubReleasesSource implements ReleasesSource {
  readonly configured: boolean;

  constructor(
    private readonly repository: string | null,
    private readonly apiUrl: string = GITHUB_API_URL,
    private readonly fetcher: Fetch = fetch,
  ) {
    this.configured = repository !== null;
  }

  async read(token: string): Promise<ReleasesReading> {
    const repository = this.repository;
    if (repository === null) {
      throw new ReleasesUnavailableError(
        "unreachable",
        "No repository is configured.",
      );
    }
    let response: Response;
    try {
      response = await this.fetcher(
        `${this.apiUrl}/repos/${repository}/releases?per_page=${String(RELEASES_PER_PAGE)}`,
        {
          headers: {
            Accept: "application/vnd.github+json",
            Authorization: `Bearer ${token}`,
            "User-Agent": "LifeOS",
            "X-GitHub-Api-Version": "2022-11-28",
          },
          signal: AbortSignal.timeout(RELEASES_TIMEOUT_MS),
        },
      );
    } catch {
      throw new ReleasesUnavailableError(
        "unreachable",
        "GitHub cannot be reached: the server may have no internet access right now.",
      );
    }
    const refusal = REFUSALS[response.status];
    if (refusal !== undefined) {
      throw new ReleasesUnavailableError("refused", refusal);
    }
    if (!response.ok) {
      throw new ReleasesUnavailableError(
        "unreachable",
        `GitHub answered with the status ${String(response.status)}.`,
      );
    }
    const body: unknown = await response.json().catch(() => null);
    if (!Array.isArray(body)) {
      throw new ReleasesUnavailableError(
        "unreachable",
        "GitHub sent an answer that is not a list of releases.",
      );
    }
    return {
      releases: (body as unknown[])
        .map((raw) => releaseOf(raw, repository))
        .filter((release) => release !== null),
      tokenExpiresOn: expiryDateOf(response.headers.get(EXPIRY_HEADER)),
    };
  }
}
