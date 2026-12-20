import { toolsOf, type Noun } from "../../language-tools";

const { count } = toolsOf("en");

const WEEK: Noun = { one: "week", several: "weeks" };
const DAY: Noun = { one: "day", several: "days" };
const NIGHT: Noun = { one: "night", several: "nights" };

export const studioWindow = {
  pages: (area: string) => `${area} pages`,
  sections: (area: string) => `${area} sections`,
  siblings: "Pages of this section",
  showList: "Show the page list",
  hideList: "Hide the page list",
  keepList: "Keep the page list open",
  previous: (page: string) => `Previous page: ${page}`,
  noPrevious: "No previous page",
  next: (page: string) => `Next page: ${page}`,
  noNext: "No next page",
  inProgress: "in progress",
  over: {
    weeks: (weeks: number) => `over ${count(weeks, WEEK)}`,
    days: (days: number) => `over ${count(days, DAY)}`,
    nights: (nights: number) => `over ${count(nights, NIGHT)}`,
  },
  averagePeriod: (over: string) => `(average ${over})`,
  notEnoughWeeks: "Not enough weeks yet",
  notEnoughDays: "Not enough days yet",
};
