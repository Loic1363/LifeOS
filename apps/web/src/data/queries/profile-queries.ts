import type { ProfileInput, ProfileResponse } from "@lifeos/contracts";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import {
  deleteProfilePhoto,
  fetchProfile,
  putProfile,
  putProfilePhoto,
} from "../endpoints/profile-endpoints";
import type { ServerState } from "./day-queries";
import { queryKeys } from "./query-keys";

export function useProfile(): ServerState<ProfileResponse> {
  return useQuery({ queryKey: queryKeys.profile, queryFn: fetchProfile });
}

export type SaveProfile = (input: ProfileInput) => Promise<ProfileResponse>;

export function useSaveProfile(): SaveProfile {
  const client = useQueryClient();
  return useCallback(
    async (input) => {
      const saved = await putProfile(input);
      client.setQueryData(queryKeys.profile, saved);
      await client.invalidateQueries({ queryKey: queryKeys.allMilestones });
      return saved;
    },
    [client],
  );
}

export type ChangeProfilePhoto = (image: Blob) => Promise<void>;

export function useChangeProfilePhoto(): ChangeProfilePhoto {
  const client = useQueryClient();
  return useCallback(
    async (image) => {
      await putProfilePhoto(image);
      await client.invalidateQueries({ queryKey: queryKeys.profile });
    },
    [client],
  );
}

export type RemoveProfilePhoto = () => Promise<void>;

export function useRemoveProfilePhoto(): RemoveProfilePhoto {
  const client = useQueryClient();
  return useCallback(async () => {
    await deleteProfilePhoto();
    await client.invalidateQueries({ queryKey: queryKeys.profile });
  }, [client]);
}
