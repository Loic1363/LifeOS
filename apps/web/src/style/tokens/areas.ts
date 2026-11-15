export const areaNames = [
  "body",
  "sleep",
  "activity",
  "heart",
  "drinks",
  "social",
  "learning",
] as const;

export type AreaName = (typeof areaNames)[number];
