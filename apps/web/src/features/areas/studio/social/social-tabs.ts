import { ConfettiMinimalisticIcon } from "@solar-icons/react/linear/confetti-minimalistic";
import { MoonStarsIcon } from "@solar-icons/react/linear/moon-stars";
import { StarIcon } from "@solar-icons/react/linear/star";
import { UsersGroupRoundedIcon } from "@solar-icons/react/linear/users-group-rounded";

export const SOCIAL_TABS = ["outings", "people", "evenings", "score"] as const;

export type SocialTab = (typeof SOCIAL_TABS)[number];

const FIRST: SocialTab = "outings";

export const SOCIAL_GLYPHS = {
  outings: ConfettiMinimalisticIcon,
  people: UsersGroupRoundedIcon,
  evenings: MoonStarsIcon,
  score: StarIcon,
} as const;

export function socialTabOf(requested: string | null): SocialTab {
  return SOCIAL_TABS.find((tab) => tab === requested) ?? FIRST;
}

export function addressedSocialTab(tab: string): string | null {
  return tab === FIRST ? null : tab;
}
