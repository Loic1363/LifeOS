import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import { ProfilePanel } from "./ProfilePanel";
import type { PhotoSquarer } from "./square-photo";
import { useProfileEntry } from "./use-profile-entry";

export type OpenProfile = () => void;

const ProfilePanelContext = createContext<OpenProfile | null>(null);

export interface ProfilePanelProviderProps {
  autosaveDelayMilliseconds?: number;
  squareImage?: PhotoSquarer;
  children: ReactNode;
}

export function ProfilePanelProvider({
  autosaveDelayMilliseconds,
  squareImage,
  children,
}: ProfilePanelProviderProps): ReactElement {
  const [open, setOpen] = useState(false);
  const entry = useProfileEntry(
    autosaveDelayMilliseconds === undefined
      ? {}
      : { delayMilliseconds: autosaveDelayMilliseconds },
  );
  const { flush } = entry;

  const openProfile = useCallback((): void => {
    setOpen(true);
  }, []);

  const closeProfile = useCallback((): void => {
    flush();
    setOpen(false);
  }, [flush]);

  return (
    <ProfilePanelContext.Provider value={openProfile}>
      {children}
      <ProfilePanel
        open={open}
        entry={entry}
        {...(squareImage === undefined ? {} : { squareImage })}
        onClose={closeProfile}
      />
    </ProfilePanelContext.Provider>
  );
}

export function useOpenProfile(): OpenProfile {
  const openProfile = useContext(ProfilePanelContext);
  if (openProfile === null) {
    throw new Error("The profile panel is only available inside its provider");
  }
  return openProfile;
}
