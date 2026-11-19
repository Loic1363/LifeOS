export const FILES_VARIABLES_KEPT_EMPTY: Readonly<Record<string, string>> = {
  FILES_ROOT: "",
  FILES_CACHE_PATH: "",
  FILES_CACHE_MAX_MB: "",
};

export function keepFilesVariablesEmpty(
  environment: Record<string, string | undefined>,
): void {
  for (const [name, value] of Object.entries(FILES_VARIABLES_KEPT_EMPTY)) {
    environment[name] = value;
  }
}
