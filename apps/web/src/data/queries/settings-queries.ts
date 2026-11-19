import type { SettingsInput, SettingsResponse } from "@lifeos/contracts";
import {
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { useCallback } from "react";
import { fetchSettings, putSettings } from "../endpoints/settings-endpoints";
import type { ServerState } from "./day-queries";
import { queryKeys } from "./query-keys";

export function useSettings(): ServerState<SettingsResponse> {
  return useQuery({
    queryKey: queryKeys.settings,
    queryFn: fetchSettings,
    refetchOnWindowFocus: true,
  });
}

export type SaveSettings = (input: SettingsInput) => Promise<SettingsResponse>;

export function useSaveSettings(): SaveSettings {
  const client = useQueryClient();
  return useCallback(
    async (input) => {
      const saved = await putSettings(input);
      client.setQueryData(queryKeys.settings, saved);
      return saved;
    },
    [client],
  );
}

export async function settingsWithin(
  client: QueryClient,
  waitMilliseconds: number,
): Promise<SettingsResponse | null> {
  let giveUp: ReturnType<typeof setTimeout> | undefined;
  const tooLate = new Promise<null>((resolve) => {
    giveUp = setTimeout(() => {
      resolve(null);
    }, waitMilliseconds);
  });
  const answered = client
    .query({ queryKey: queryKeys.settings, queryFn: fetchSettings })
    .catch((error: unknown) => {
      console.warn(
        "The settings could not be read before the first paint",
        error,
      );
      return null;
    });
  try {
    return await Promise.race([answered, tooLate]);
  } finally {
    clearTimeout(giveUp);
  }
}
