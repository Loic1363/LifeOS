import type { ReactElement } from "react";
import type { TodayFrameProps } from "./today-frame";
import { TodayHero } from "./TodayHero";

export function ClassicTodayFrame({
  hero,
  children,
}: TodayFrameProps): ReactElement {
  return (
    <>
      <TodayHero {...hero} />
      {children}
    </>
  );
}
