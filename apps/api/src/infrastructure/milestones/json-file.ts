import { readFileSync } from "node:fs";

function readText(path: string, name: string): string {
  try {
    return readFileSync(path, "utf8");
  } catch (error) {
    throw new Error(`${name}: the file ${path} cannot be read`, {
      cause: error,
    });
  }
}

export function readJsonFile(path: string, name: string): unknown {
  const text = readText(path, name);
  try {
    return JSON.parse(text) as unknown;
  } catch (error) {
    const reason = error instanceof Error ? error.message : "unreadable";
    throw new Error(`${name}: the file ${path} is not valid JSON (${reason})`, {
      cause: error,
    });
  }
}
