import type { SocialPeople } from "@lifeos/contracts";
import { toLocalDate } from "../../../../data";
import type { Wording } from "../../../../style";
import type {
  BubblePerson,
  KeyFigureProps,
  PersonBar,
  QuietPerson,
} from "../../../../ui";

export const BUBBLES_MOST = 10;
export const BARS_MOST = 6;
export const LONG_ABSENCE_DAYS = 30;
const QUIET_SCALE_DAYS = 2 * LONG_ABSENCE_DAYS;

export function bubblePeopleOf(
  people: SocialPeople,
  { formats, messages }: Wording,
): readonly BubblePerson[] {
  const words = messages.studioSocialTabs.person;
  return people.seen
    .slice(0, BUBBLES_MOST)
    .map(({ person, outings, lastSeen }) => ({
      person,
      outings,
      lead: person.name,
      valueText: words.seen(
        person.name,
        outings,
        formats.formatDate(toLocalDate(lastSeen)),
      ),
    }));
}

export function personBarsOf(
  people: SocialPeople,
  { formats, messages }: Wording,
): readonly PersonBar[] {
  const words = messages.studioSocialTabs.person;
  return people.seen
    .slice(0, BARS_MOST)
    .map(({ person, outings, lastSeen }) => ({
      person,
      value: outings,
      valueLabel: String(outings),
      valueText: words.seen(
        person.name,
        outings,
        formats.formatDate(toLocalDate(lastSeen)),
      ),
    }));
}

export function quietShareOf(daysSince: number): number {
  return Math.min(1, Math.max(0, daysSince / QUIET_SCALE_DAYS));
}

export function quietPeopleOf(
  people: SocialPeople,
  { formats, messages }: Wording,
): readonly QuietPerson[] {
  const words = messages.studioSocialTabs.people;
  return people.quiet.map(({ person, outings, lastSeen, daysSince }) => ({
    person,
    daysText: words.daysAgo(daysSince),
    share: quietShareOf(daysSince),
    long: daysSince > LONG_ABSENCE_DAYS,
    valueText: words.quietSeen(
      person.name,
      outings,
      formats.formatDate(toLocalDate(lastSeen)),
    ),
  }));
}

export function peopleFiguresOf(
  people: SocialPeople,
  { formats, messages }: Wording,
): readonly KeyFigureProps[] {
  const words = messages.studioSocialTabs.people;
  const [most] = people.seen;
  return [
    most === undefined
      ? { label: words.mostSeen, value: "–", note: words.noPeople }
      : {
          label: words.mostSeen,
          value: most.person.name,
          note: words.mostSeenNote(most.outings),
        },
    people.averageGroup === null
      ? { label: words.group, value: "–", note: words.noGroup }
      : {
          label: words.group,
          value: formats.formatOneDecimal(people.averageGroup),
          unit: words.groupUnit,
        },
  ];
}
