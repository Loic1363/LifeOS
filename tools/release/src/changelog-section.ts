import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  releaseRepository,
  releasedSection,
  withAbsoluteReportLinks,
} from "./changelog.ts";
import { CHANGELOG_FILE } from "./git-commands.ts";
import { REPOSITORY_ROOT } from "./release.ts";

const DATE_FLAG = "--date";

const [requestedVersion = "", flag] = process.argv.slice(2);
const version = requestedVersion.replace(/^v/, "");
const section = releasedSection(
  readFileSync(join(REPOSITORY_ROOT, CHANGELOG_FILE), "utf8"),
  version,
);
if (section === null) {
  console.error(`${CHANGELOG_FILE} has no section for ${requestedVersion}`);
  process.exitCode = 1;
} else if (flag === DATE_FLAG) {
  console.log(section.date);
} else {
  console.log(
    withAbsoluteReportLinks(
      section.body,
      releaseRepository(process.env),
      version,
    ),
  );
}
