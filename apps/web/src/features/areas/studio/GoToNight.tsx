import type { CalendarDateText } from "@lifeos/contracts";
import { CalendarMinimalisticIcon } from "@solar-icons/react/linear/calendar-minimalistic";
import { useState, type ReactElement } from "react";
import {
  DateField,
  StudioButton,
  StudioPopover,
  useWording,
} from "../../../ui";

export interface GoToNightProps {
  chosen: CalendarDateText;
  first: CalendarDateText;
  last: CalendarDateText;
  onChoose: (day: CalendarDateText) => void;
}

export function GoToNight({
  chosen,
  first,
  last,
  onChoose,
}: GoToNightProps): ReactElement {
  const words = useWording().messages.studioSleep;
  const [open, setOpen] = useState(false);
  return (
    <>
      <StudioButton
        glyph={CalendarMinimalisticIcon}
        label={words.goToNight}
        labelled
        expanded={open}
        onClick={() => {
          setOpen(!open);
        }}
      />
      {open && (
        <StudioPopover
          label={words.goToNight}
          onClose={() => {
            setOpen(false);
          }}
        >
          <DateField
            label={words.chooseNight}
            value={chosen}
            min={first}
            max={last}
            onChange={(day) => {
              if (day >= first && day <= last) {
                onChoose(day);
              }
            }}
          />
        </StudioPopover>
      )}
    </>
  );
}
