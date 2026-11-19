import { posix, win32 } from "node:path";
import { describe, expect, it } from "vitest";
import { ENTRY_NAME_MAX_LENGTH } from "./entry-name.js";
import {
  type PathFlavour,
  RELATIVE_PATH_MAX_LENGTH,
  ROOT_PATH,
  type RelativePath,
  childPath,
  formatRelativePath,
  isRootPath,
  isSameOrInside,
  isSamePath,
  locate,
  nameOf,
  parentOf,
  parseRelativePath,
  staysInside,
  trashPath,
} from "./relative-path.js";

function parsed(text: string): RelativePath {
  const result = parseRelativePath(text);
  if (!result.ok) {
    throw new Error(`${text} was refused`);
  }
  return result.value;
}

function forged(...segments: string[]): RelativePath {
  return { segments } as unknown as RelativePath;
}

const FLAVOURS: readonly (readonly [string, PathFlavour, string])[] = [
  ["Windows, a share", win32, "\\\\host\\share"],
  ["Windows, a mapped drive", win32, "Z:\\"],
  ["Windows, a folder", win32, "C:\\Users\\someone\\files"],
  ["POSIX", posix, "/srv/files"],
];

const ESCAPES: readonly (readonly [string, string])[] = [
  ["a parent step", ".."],
  ["a parent step after a folder", "Photos/.."],
  ["a parent step in the middle", "Photos/../../secret"],
  ["many parent steps", "../../../etc/passwd"],
  ["a current step", "."],
  ["a current step in the middle", "Photos/./beach.jpg"],
  ["a POSIX absolute path", "/etc/passwd"],
  ["a doubled separator", "Photos//beach.jpg"],
  ["a trailing separator", "Photos/"],
  ["a UNC path with slashes", "//host/share/file.txt"],
  ["a UNC path with backslashes", "\\\\host\\share\\file.txt"],
  ["a backslash between folders", "Photos\\beach.jpg"],
  ["a backslash parent step", "Photos\\..\\..\\secret"],
  ["a drive letter", "C:"],
  ["a drive path with slashes", "C:/Windows/system.ini"],
  ["a drive path with backslashes", "C:\\Windows\\system.ini"],
  ["a drive-relative path", "C:secret.txt"],
  ["an alternate data stream", "notes.txt:hidden"],
  ["a device namespace", "\\\\.\\PhysicalDrive0"],
  ["a long path prefix", "\\\\?\\C:\\Windows"],
  ["a less-than sign", "a<b"],
  ["a greater-than sign", "a>b"],
  ["a double quote", 'a"b'],
  ["a pipe", "a|b"],
  ["a question mark", "a?b"],
  ["an asterisk", "a*b"],
  ["a NUL character", "a\u0000b"],
  ["a line feed", "a\nb"],
  ["a tab", "a\tb"],
  ["a delete character", "a\u007fb"],
  ["a name ending with a dot", "notes."],
  ["a name of dots only", "..."],
  ["a name ending with a space", "notes "],
  ["a folder ending with a dot", "Photos./beach.jpg"],
  ["the device CON", "CON"],
  ["the device con in lower case", "con"],
  ["the device NUL with an extension", "NUL.txt"],
  ["the device nul with two extensions", "nul.tar.gz"],
  ["the device AUX before a space", "aux .txt"],
  ["the device PRN in a folder", "Photos/PRN"],
  ["the device COM1", "COM1"],
  ["the device com9 with an extension", "com9.log"],
  ["the device LPT1", "LPT1"],
  ["the device LPT with a superscript digit", "LPT¹"],
  ["the device COM with a superscript digit", "COM²"],
  ["the console input device", "CONIN$"],
  ["the console output device", "conout$"],
  ["a name longer than the limit", "a".repeat(ENTRY_NAME_MAX_LENGTH + 1)],
  [
    "a path longer than the limit",
    Array.from({ length: 50 }, () => "a".repeat(100)).join("/"),
  ],
  ["the trash folder", ".lifeos-trash"],
  ["an item of the trash folder", ".lifeos-trash/items/x/content/a.txt"],
  ["the trash folder in another case", ".LifeOS-Trash/items"],
];

const FORGED_ESCAPES: readonly (readonly [string, readonly string[]])[] = [
  ["parent step", [".."]],
  ["parent step after a folder", ["Photos", "..", "..", "secret"]],
  ["parent step hidden in one part", ["Photos/../../secret"]],
  ["parent step for each folder, and one more", ["a", "b", "..", "..", ".."]],
];

describe("parseRelativePath", () => {
  it("reads the empty text as the root", () => {
    expect(parsed("")).toBe(ROOT_PATH);
    expect(isRootPath(parsed(""))).toBe(true);
  });

  it.each([
    "notes.txt",
    "Photos/2026/beach.jpg",
    "Été 2026/Noël à la mer.jpg",
    "archive.tar.gz",
    ".hidden",
    "a b/c d",
    "Photos/.lifeos-trash",
    "console",
    "com10",
    "nul2.txt",
    "a".repeat(ENTRY_NAME_MAX_LENGTH),
  ])("accepts %j", (text) => {
    expect(formatRelativePath(parsed(text))).toBe(text);
  });

  it.each(ESCAPES)("refuses %s", (_, text) => {
    const result = parseRelativePath(text);

    expect(result.ok).toBe(false);
    expect(result.ok ? [] : result.issues.map((issue) => issue.path)).toEqual([
      ["path"],
    ]);
  });

  it("accepts a path of the longest length and names the field it was given", () => {
    const longest = Array.from({ length: 40 }, () => "a".repeat(100)).join("/");
    const refused = parseRelativePath("..", ["destination"]);

    expect(longest.length).toBeLessThanOrEqual(RELATIVE_PATH_MAX_LENGTH);
    expect(parseRelativePath(longest).ok).toBe(true);
    expect(refused.ok ? [] : refused.issues[0]?.path).toEqual(["destination"]);
  });
});

describe("a path that was accepted", () => {
  it("gives its name, its parent and its children", () => {
    const beach = parsed("Photos/2026/beach.jpg");

    expect(nameOf(beach)).toBe("beach.jpg");
    expect(formatRelativePath(parentOf(beach))).toBe("Photos/2026");
    expect(formatRelativePath(childPath(parentOf(beach), "dune.jpg"))).toBe(
      "Photos/2026/dune.jpg",
    );
    expect(nameOf(ROOT_PATH)).toBe("");
    expect(isRootPath(parentOf(parsed("Photos")))).toBe(true);
  });

  it("refuses to take a child whose name breaks a rule", () => {
    expect(() => childPath(ROOT_PATH, "..")).toThrow();
    expect(() => childPath(ROOT_PATH, "a/b")).toThrow();
    expect(() => childPath(ROOT_PATH, "NUL")).toThrow();
  });

  it("knows whether it is the same as, or inside, another, whatever the case", () => {
    expect(isSameOrInside(parsed("Photos"), parsed("Photos/2026"))).toBe(true);
    expect(isSameOrInside(parsed("Photos"), parsed("photos/2026"))).toBe(true);
    expect(isSameOrInside(parsed("Photos"), parsed("Photos"))).toBe(true);
    expect(isSameOrInside(parsed("Photos"), parsed("Photos 2/a"))).toBe(false);
    expect(isSameOrInside(parsed("Photos/2026"), parsed("Photos"))).toBe(false);
    expect(isSameOrInside(ROOT_PATH, parsed("anything"))).toBe(true);
    expect(isSamePath(parsed("Photos"), parsed("PHOTOS"))).toBe(true);
    expect(isSamePath(parsed("Photos"), parsed("Photos/2026"))).toBe(false);
  });
});

describe("trashPath", () => {
  it("builds a path inside the trash folder, which a browser path cannot name", () => {
    const item = trashPath(".lifeos-trash", "items", "20261119t190512-3f9a2c");

    expect(formatRelativePath(item)).toBe(
      ".lifeos-trash/items/20261119t190512-3f9a2c",
    );
    expect(parseRelativePath(formatRelativePath(item)).ok).toBe(false);
  });

  it("still refuses a name that breaks a rule", () => {
    expect(() => trashPath(".lifeos-trash", "..")).toThrow();
    expect(() => trashPath(".lifeos-trash", "a/b")).toThrow();
  });
});

describe.each(FLAVOURS)("locate on %s", (_, flavour, root) => {
  it("joins an accepted path under the root", () => {
    const located = locate(root, parsed("Photos/2026/beach.jpg"), flavour);

    expect(located).toBe(flavour.join(root, "Photos", "2026", "beach.jpg"));
    expect(staysInside(root, located ?? "", flavour)).toBe(true);
    expect(locate(root, ROOT_PATH, flavour)).toBe(flavour.join(root));
  });

  it("keeps a forged absolute part under the root", () => {
    const located = locate(root, forged("/etc/passwd"), flavour);

    expect(located).toBe(flavour.join(root, "etc", "passwd"));
  });

  it.each(FORGED_ESCAPES)(
    "never lands outside the root with a forged %s",
    (_, segments) => {
      const located = locate(root, forged(...segments), flavour);

      expect(located === null || staysInside(root, located, flavour)).toBe(
        true,
      );
    },
  );
});

describe.each([
  ["a Windows folder", win32, "C:\\Users\\someone\\files"],
  ["a POSIX folder", posix, "/srv/files"],
] as const)("locate under %s", (_, flavour, root) => {
  it.each(FORGED_ESCAPES)("refuses a forged %s", (_, segments) => {
    expect(locate(root, forged(...segments), flavour)).toBeNull();
  });
});

describe("staysInside", () => {
  it.each([
    ["the root itself", "/srv/files", true],
    ["a file", "/srv/files/a.txt", true],
    ["a deep file", "/srv/files/a/b/c.txt", true],
    ["a child whose name starts with two dots", "/srv/files/..hidden", true],
    ["the parent", "/srv", false],
    ["a sibling with the same prefix", "/srv/files2/a.txt", false],
    ["another tree", "/etc/passwd", false],
    ["the file system root", "/", false],
  ])("on POSIX, %s", (_, candidate, inside) => {
    expect(staysInside("/srv/files", candidate, posix)).toBe(inside);
  });

  it.each([
    ["the share itself", "\\\\host\\share", true],
    ["a file", "\\\\host\\share\\a.txt", true],
    ["a file in another case", "\\\\HOST\\SHARE\\A.txt", true],
    ["a child whose name starts with two dots", "\\\\host\\share\\..x", true],
    ["another share of the host", "\\\\host\\other\\a.txt", false],
    ["a share with the same prefix", "\\\\host\\share2\\a.txt", false],
    ["another host", "\\\\elsewhere\\share\\a.txt", false],
    ["a local drive", "C:\\Windows\\system.ini", false],
  ])("on a Windows share, %s", (_, candidate, inside) => {
    expect(staysInside("\\\\host\\share", candidate, win32)).toBe(inside);
  });

  it.each([
    ["the folder itself", "C:\\data\\files", true],
    ["a file", "C:\\data\\files\\a.txt", true],
    ["a file in another case", "c:\\DATA\\Files\\a.txt", true],
    ["the parent", "C:\\data", false],
    ["a sibling with the same prefix", "C:\\data\\files-old\\a.txt", false],
    ["another drive", "D:\\data\\files\\a.txt", false],
    ["a share", "\\\\host\\share\\a.txt", false],
  ])("on a Windows folder, %s", (_, candidate, inside) => {
    expect(staysInside("C:\\data\\files", candidate, win32)).toBe(inside);
  });
});
