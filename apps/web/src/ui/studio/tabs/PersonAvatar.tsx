import type { ReactElement } from "react";
import { studioTabsSizesPx } from "../../../style";
import { useWholeColumns } from "../../charts/use-whole-columns";
import styles from "./PersonAvatar.module.css";
import tones from "./person-tones.module.css";

export const PERSON_TONES = [
  "zero",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
] as const;

export type PersonTone = (typeof PERSON_TONES)[number];

export interface AvatarPerson {
  readonly id: number;
  readonly name: string;
}

export function personToneOf(id: number): PersonTone {
  const count = PERSON_TONES.length;
  return PERSON_TONES[((id % count) + count) % count] ?? "zero";
}

export function initialOf(name: string): string {
  const [first = ""] = Array.from(name.trim());
  return first.toLocaleUpperCase();
}

export function PersonAvatar({
  person,
  size = "regular",
}: {
  person: AvatarPerson;
  size?: "regular" | "small";
}): ReactElement {
  return (
    <span
      className={`${tones["tone"] ?? ""} ${styles["avatar"] ?? ""}`}
      data-person={personToneOf(person.id)}
      data-size={size}
      data-part="avatar"
    >
      <span className={styles["initial"]} aria-hidden="true">
        {initialOf(person.name)}
      </span>
      <span className={styles["name"]} data-part="avatar-name">
        {person.name}
      </span>
    </span>
  );
}

const AVATAR_COLUMN = {
  column: studioTabsSizesPx.avatar,
  gap: studioTabsSizesPx.avatarGap,
} as const;

export function avatarsShown(count: number, fitting: number): number {
  if (count <= fitting) {
    return count;
  }
  return Math.max(0, fitting - 1);
}

export function AvatarRow({
  people,
  label,
  othersLabel,
}: {
  people: readonly AvatarPerson[];
  label: string;
  othersLabel: (count: number) => string;
}): ReactElement {
  const [room, fitting] = useWholeColumns(AVATAR_COLUMN);
  const shown = avatarsShown(people.length, fitting);
  const others = people.length - shown;
  return (
    <span ref={room} className={styles["room"]}>
      <span
        className={styles["row"]}
        role="list"
        aria-label={label}
        data-part="avatar-row"
      >
        {people.slice(0, shown).map((person) => (
          <span key={person.id} role="listitem">
            <PersonAvatar person={person} />
          </span>
        ))}
        {others > 0 && (
          <span
            role="listitem"
            className={styles["others"]}
            data-part="avatar-others"
            aria-label={othersLabel(others)}
          >
            +{others}
          </span>
        )}
      </span>
    </span>
  );
}
