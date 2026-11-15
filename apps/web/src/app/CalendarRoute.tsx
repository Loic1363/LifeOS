import type { ReactElement } from "react";
import { useSearchParams } from "react-router";
import { brusselsMoment } from "../data";
import { CalendarPage } from "../features/calendar/CalendarPage";
import { resolveDate, resolveView } from "../features/calendar/calendar-view";
import { useNarrowViewport } from "../ui";

const VIEW_PARAMETER = "view";
const DATE_PARAMETER = "date";

export function CalendarRoute(): ReactElement {
  const narrow = useNarrowViewport();
  const [parameters, setParameters] = useSearchParams();
  const requestedDate = parameters.get(DATE_PARAMETER);
  return (
    <CalendarPage
      view={resolveView(parameters.get(VIEW_PARAMETER), narrow)}
      date={
        requestedDate === null
          ? null
          : resolveDate(requestedDate, brusselsMoment(new Date()).date)
      }
      onNavigate={(view, date) => {
        setParameters({ [VIEW_PARAMETER]: view, [DATE_PARAMETER]: date });
      }}
    />
  );
}
