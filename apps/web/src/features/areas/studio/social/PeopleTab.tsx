import type { SocialResponse } from "@lifeos/contracts";
import type { ReactElement } from "react";
import {
  AvatarRow,
  BoardRow,
  CounterFigure,
  KeyFigure,
  KeyFigures,
  PeopleBars,
  PeopleBubbles,
  QuietPeople,
  StudioBoard,
  useWording,
} from "../../../../ui";
import {
  BARS_MOST,
  bubblePeopleOf,
  peopleFiguresOf,
  personBarsOf,
  quietPeopleOf,
} from "./people-view";
import { SocialFigures } from "./SocialFigures";

export function PeopleTab({
  social,
}: {
  social: SocialResponse;
}): ReactElement {
  const wording = useWording();
  const words = wording.messages.studioSocialTabs;
  const { people } = social;
  const count = people.seen.length;
  const bubbles = bubblePeopleOf(people, wording);
  const quiet = quietPeopleOf(people, wording);
  return (
    <StudioBoard>
      <BoardRow layout="thirds">
        <CounterFigure
          title={words.people.seenTitle}
          slots={[
            { value: String(count), unit: words.people.peopleUnit(count) },
          ]}
          line={
            count === 0
              ? words.people.noPeople
              : words.people.newPeople(people.newCount)
          }
        >
          {count > 0 && (
            <AvatarRow
              people={people.seen.map(({ person }) => person)}
              label={words.people.seenTitle}
              othersLabel={words.person.others}
            />
          )}
        </CounterFigure>
        <PeopleBubbles
          title={words.people.bubblesTitle}
          summary={words.people.bubblesSummary(bubbles.length)}
          people={bubbles}
          info={{
            label: words.people.bubblesInfo,
            text: words.people.bubblesText,
          }}
          emptyMessage={words.people.noPeople}
        />
        <PeopleBars
          title={words.people.mostSeenTitle}
          summary={words.people.bubblesSummary(Math.min(count, BARS_MOST))}
          people={personBarsOf(people, wording)}
          emptyMessage={words.people.noPeople}
        />
      </BoardRow>
      <BoardRow layout="wide-first">
        <QuietPeople
          title={words.people.quietTitle}
          summary={words.people.bubblesSummary(quiet.length)}
          people={quiet}
          info={{
            label: words.people.quietInfo,
            text: words.people.quietText,
          }}
          emptyMessage={words.people.noQuiet}
        />
        <SocialFigures>
          <KeyFigures>
            {peopleFiguresOf(people, wording).map((figure) => (
              <KeyFigure key={figure.label} {...figure} />
            ))}
          </KeyFigures>
        </SocialFigures>
      </BoardRow>
    </StudioBoard>
  );
}
