import type { ReactElement } from "react";
import { Outlet } from "react-router";
import { EnglishScope } from "../ui";

export function EnglishScreens(): ReactElement {
  return (
    <EnglishScope>
      <Outlet />
    </EnglishScope>
  );
}
