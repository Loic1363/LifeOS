import { AddIcon } from "@solar-icons/react/linear/add";
import { Pen2Icon } from "@solar-icons/react/linear/pen-2";
import type { MouseEvent, ReactElement } from "react";
import { useCalendarActions, useCalendars } from "../../data";
import { Icon, SidebarCalendarItem, SidebarSection } from "../../ui";
import { useCalendarPanel } from "./CalendarPanelProvider";

export interface CalendarSidebarSectionProps {
  href: string;
  onFollow: (event: MouseEvent<HTMLElement>) => void;
}

export function CalendarSidebarSection({
  href,
  onFollow,
}: CalendarSidebarSectionProps): ReactElement {
  const calendars = useCalendars().data;
  const actions = useCalendarActions();
  const panel = useCalendarPanel();

  return (
    <SidebarSection
      label="Calendars"
      action={{
        label: "Add calendar",
        icon: <Icon glyph={AddIcon} />,
        onClick: panel.openNew,
      }}
    >
      {calendars?.calendars.map((calendar) => (
        <SidebarCalendarItem
          key={calendar.id}
          color={calendar.color}
          label={calendar.name}
          visible={calendar.visible}
          href={href}
          action={{
            label: `Edit ${calendar.name}`,
            icon: <Icon glyph={Pen2Icon} size="sm" />,
            onClick: () => {
              panel.openEdit(calendar);
            },
          }}
          onToggle={() => {
            void actions.setCalendarVisible(calendar, !calendar.visible);
          }}
          onClick={onFollow}
        />
      ))}
    </SidebarSection>
  );
}
