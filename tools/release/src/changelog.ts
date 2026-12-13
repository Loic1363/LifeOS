export interface TaskReport {
  readonly number: number;
  readonly file: string;
  readonly title: string;
}

export const CHANGELOG_HEADER = `# Changelog

Each version lists the task reports merged since the version before it. The newest version comes first.
`;

const SECTION_HEADING = /^## \[([^\]]+)\] — (\d{4}-\d{2}-\d{2})$/;
const LISTED_REPORT = /^- (\d{4}) — /;
const REPORT_FILE = /^(\d{4})-[a-z0-9-]+\.md$/;
const REPORT_TITLE = /^# Report \d{4} — (.+)$/;

export function isReportFile(name: string): boolean {
  return REPORT_FILE.test(name) && !name.endsWith("-progress.md");
}

export function reportOf(file: string, content: string): TaskReport {
  const number = Number(REPORT_FILE.exec(file)?.[1]);
  const firstLine = content.split(/\r?\n/, 1)[0] ?? "";
  const title =
    REPORT_TITLE.exec(firstLine.trim())?.[1] ?? file.replace(/\.md$/, "");
  return { number, file, title };
}

export function highestListedReport(changelog: string): number {
  let highest = 0;
  for (const line of changelog.split(/\r?\n/)) {
    const listed = LISTED_REPORT.exec(line);
    if (listed?.[1] !== undefined) {
      highest = Math.max(highest, Number(listed[1]));
    }
  }
  return highest;
}

export function reportsSince(
  reports: readonly TaskReport[],
  changelog: string,
): TaskReport[] {
  const highest = highestListedReport(changelog);
  return reports
    .filter((report) => report.number > highest)
    .sort((left, right) => left.number - right.number);
}

export function sectionOf(
  version: string,
  date: string,
  reports: readonly TaskReport[],
): string {
  const lines =
    reports.length === 0
      ? ["- No task report since the version before."]
      : reports.map(
          (report) =>
            `- ${String(report.number).padStart(4, "0")} — ${report.title} ([report](docs/reports/${report.file}))`,
        );
  return [`## [${version}] — ${date}`, "", ...lines, ""].join("\n");
}

export function withSection(changelog: string, section: string): string {
  const current = changelog.trim() === "" ? CHANGELOG_HEADER : changelog;
  const lines = current.split("\n");
  const firstSection = lines.findIndex((line) => SECTION_HEADING.test(line));
  if (firstSection < 0) {
    return `${current.trimEnd()}\n\n${section}`;
  }
  const before = lines.slice(0, firstSection).join("\n").trimEnd();
  const after = lines.slice(firstSection).join("\n");
  return `${before}\n\n${section}\n${after}`;
}

export interface ReleasedSection {
  readonly date: string;
  readonly body: string;
}

export function releasedSection(
  changelog: string,
  version: string,
): ReleasedSection | null {
  const lines = changelog.split(/\r?\n/);
  const start = lines.findIndex(
    (line) => SECTION_HEADING.exec(line)?.[1] === version,
  );
  if (start < 0) {
    return null;
  }
  const date = SECTION_HEADING.exec(lines[start] ?? "")?.[2] ?? "";
  const next = lines.findIndex(
    (line, index) => index > start && SECTION_HEADING.test(line),
  );
  const body = lines
    .slice(start + 1, next < 0 ? undefined : next)
    .join("\n")
    .trim();
  return { date, body };
}

export const FALLBACK_REPOSITORY = "Loic1363/LifeOS";

const RELATIVE_REPORT_LINK = /\]\(docs\/reports\/([^)\s]+)\)/g;

export function releaseRepository(
  environment: Readonly<Record<string, string | undefined>>,
): string {
  const repository = environment["GITHUB_REPOSITORY"]?.trim();
  return repository === undefined || repository === ""
    ? FALLBACK_REPOSITORY
    : repository;
}

export function withAbsoluteReportLinks(
  body: string,
  repository: string,
  version: string,
): string {
  return body.replace(
    RELATIVE_REPORT_LINK,
    (_link, file: string) =>
      `](https://github.com/${repository}/blob/v${version}/docs/reports/${file})`,
  );
}
