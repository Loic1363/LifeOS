import { createInterface } from "node:readline/promises";
import { isConfirmed } from "./database-reset.ts";

export async function askForDatabaseName(
  question: string,
  databaseName: string,
): Promise<boolean> {
  const prompt = createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  try {
    const answer = await prompt.question(question);
    return isConfirmed(answer, databaseName);
  } finally {
    prompt.close();
  }
}
