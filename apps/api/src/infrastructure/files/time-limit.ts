export class TimeLimitError extends Error {
  constructor(limitMs: number) {
    super(`No answer within ${String(limitMs)} ms`);
    this.name = "TimeLimitError";
  }
}

export function isTimeLimitError(error: unknown): error is TimeLimitError {
  return error instanceof TimeLimitError;
}

export function withTimeLimit<T>(
  work: Promise<T>,
  limitMs: number,
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new TimeLimitError(limitMs));
    }, limitMs);
    work.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error instanceof Error ? error : new Error(String(error)));
      },
    );
  });
}
