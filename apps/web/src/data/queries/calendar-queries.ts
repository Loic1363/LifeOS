import type {
  Calendar,
  CalendarEvent,
  CalendarEventInput,
  CalendarInput,
  CalendarsResponse,
  DayMarksResponse,
  OccurrencesResponse,
} from "@lifeos/contracts";
import {
  skipToken,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { useMemo } from "react";
import {
  deleteCalendar,
  deleteCalendarEvent,
  fetchCalendarEvent,
  fetchCalendars,
  fetchDayMarks,
  fetchOccurrences,
  postCalendar,
  postCalendarEvent,
  putCalendar,
  putCalendarEvent,
} from "../endpoints/calendar-endpoints";
import type { DayRange } from "../endpoints/endpoints";
import type { ServerState } from "./day-queries";
import { queryKeys } from "./query-keys";

export function useCalendars(): ServerState<CalendarsResponse> {
  return useQuery({ queryKey: queryKeys.calendars, queryFn: fetchCalendars });
}

export function useOccurrences(
  range: DayRange | undefined,
): ServerState<OccurrencesResponse> {
  return useQuery({
    queryKey: queryKeys.occurrences(range ?? { from: "", to: "" }),
    queryFn: range === undefined ? skipToken : () => fetchOccurrences(range),
    placeholderData: (previous) => previous,
  });
}

export function useDayMarks(
  range: DayRange | undefined,
): ServerState<DayMarksResponse> {
  return useQuery({
    queryKey: queryKeys.dayMarks(range ?? { from: "", to: "" }),
    queryFn: range === undefined ? skipToken : () => fetchDayMarks(range),
  });
}

export function useCalendarEvent(
  id: number | undefined,
): ServerState<CalendarEvent> {
  return useQuery({
    queryKey: queryKeys.calendarEvent(id ?? 0),
    queryFn: id === undefined ? skipToken : () => fetchCalendarEvent(id),
  });
}

export interface CalendarActions {
  readonly saveCalendar: (
    id: number | null,
    input: CalendarInput,
  ) => Promise<Calendar>;
  readonly removeCalendar: (id: number) => Promise<void>;
  readonly setCalendarVisible: (
    calendar: Calendar,
    visible: boolean,
  ) => Promise<void>;
  readonly saveEvent: (
    id: number | null,
    input: CalendarEventInput,
  ) => Promise<CalendarEvent>;
  readonly removeEvent: (id: number) => Promise<void>;
}

async function reloadCalendars(client: QueryClient): Promise<void> {
  await Promise.all([
    client.invalidateQueries({ queryKey: queryKeys.calendars }),
    client.invalidateQueries({ queryKey: queryKeys.allOccurrences }),
    client.invalidateQueries({ queryKey: queryKeys.allDayMarks }),
  ]);
}

function showAs(
  client: QueryClient,
  change: (calendars: CalendarsResponse) => CalendarsResponse,
): void {
  client.setQueryData<CalendarsResponse>(queryKeys.calendars, (current) =>
    current === undefined ? undefined : change(current),
  );
}

export function calendarActions(client: QueryClient): CalendarActions {
  return {
    saveCalendar: async (id, input) => {
      const saved =
        id === null ? await postCalendar(input) : await putCalendar(id, input);
      await reloadCalendars(client);
      return saved;
    },
    removeCalendar: async (id) => {
      await deleteCalendar(id);
      await reloadCalendars(client);
    },
    setCalendarVisible: async (calendar, visible) => {
      showAs(client, (current) => ({
        ...current,
        calendars: current.calendars.map((candidate) =>
          candidate.id === calendar.id ? { ...candidate, visible } : candidate,
        ),
      }));
      try {
        await putCalendar(calendar.id, {
          name: calendar.name,
          color: calendar.color,
          visible,
          sources: calendar.sources,
        });
      } finally {
        await reloadCalendars(client);
      }
    },
    saveEvent: async (id, input) => {
      const saved =
        id === null
          ? await postCalendarEvent(input)
          : await putCalendarEvent(id, input);
      client.setQueryData(queryKeys.calendarEvent(saved.id), saved);
      await reloadCalendars(client);
      return saved;
    },
    removeEvent: async (id) => {
      await deleteCalendarEvent(id);
      client.removeQueries({ queryKey: queryKeys.calendarEvent(id) });
      await reloadCalendars(client);
    },
  };
}

export function useCalendarActions(): CalendarActions {
  const client = useQueryClient();
  return useMemo(() => calendarActions(client), [client]);
}
