import { createInterface } from "node:readline";

export const NEW_PASSWORD_QUESTION = "New Files password: ";
export const SAME_PASSWORD_QUESTION = "The same password again: ";

const END_OF_LINE: readonly string[] = ["\r", "\n"];
const ERASE: readonly string[] = ["\u007f", "\b"];
const INTERRUPT = "\u0003";

function typedWithoutEcho(question: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const input = process.stdin;
    let typed = "";
    const stop = (): void => {
      input.off("data", read);
      input.setRawMode(false);
      input.pause();
      process.stdout.write("\n");
    };
    const read = (chunk: string): void => {
      for (const character of chunk) {
        if (END_OF_LINE.includes(character)) {
          stop();
          resolve(typed);
          return;
        }
        if (character === INTERRUPT) {
          stop();
          reject(new Error("Cancelled: nothing was changed."));
          return;
        }
        typed = ERASE.includes(character)
          ? typed.slice(0, -1)
          : typed + character;
      }
    };
    process.stdout.write(question);
    input.setEncoding("utf8");
    input.setRawMode(true);
    input.resume();
    input.on("data", read);
  });
}

async function firstTwoLines(): Promise<readonly [string, string]> {
  const lines: string[] = [];
  for await (const line of createInterface({ input: process.stdin })) {
    lines.push(line);
    if (lines.length === 2) {
      break;
    }
  }
  return [lines[0] ?? "", lines[1] ?? ""];
}

export async function askForPasswordTwice(): Promise<
  readonly [string, string]
> {
  if (!process.stdin.isTTY) {
    return firstTwoLines();
  }
  const first = await typedWithoutEcho(NEW_PASSWORD_QUESTION);
  const second = await typedWithoutEcho(SAME_PASSWORD_QUESTION);
  return [first, second];
}
