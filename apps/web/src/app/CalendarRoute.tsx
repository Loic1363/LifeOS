import type { ReactElement } from "react";
import { useSearchParams } from "react-router";
import { brusselsMoment } from "../data";
import { CalendarPage } from "../features/calendar/CalendarPage";
import {
  resolveDate,
  resolveOpenDay,
  resolveView,
} from "../features/calendar/calendar-view";

const VIEW_PARAMETER = "view";
const DATE_PARAMETER = "date";
const DAY_PARAMETER = "day";

export function CalendarRoute(): ReactElement {
  const [parameters, setParameters] = useSearchParams();
  const requestedDate = parameters.get(DATE_PARAMETER);
  return (
    <CalendarPage
      view={resolveView(parameters.get(VIEW_PARAMETER))}
      date={
        requestedDate === null
          ? null
          : resolveDate(requestedDate, brusselsMoment(new Date()).date)
      }
      openDay={resolveOpenDay(parameters.get(DAY_PARAMETER))}
      onNavigate={(view, date, openDay) => {
        setParameters({
          [VIEW_PARAMETER]: view,
          [DATE_PARAMETER]: date,
          ...(openDay === null ? {} : { [DAY_PARAMETER]: openDay }),
        });
      }}
    />
  );
}
