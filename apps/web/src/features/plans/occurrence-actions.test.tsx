import type { CalendarDateText } from "@lifeos/contracts";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  OccurrenceActionButtons,
  moreActionsLabel,
  type ActionsLayout,
} from "./OccurrenceActions";
import {
  PLANS_TODAY,
  WEEK_START,
  gymPlan,
  planOccurrence,
  stretchingPlan,
  vacuumPlan,
} from "./plan-samples";

const FIXED_DAY = vacuumPlan().next ?? planOccurrence();
const VACUUM = planOccurrence({
  doneWithin: { from: WEEK_START, to: PLANS_TODAY },
  postponeWithin: { from: PLANS_TODAY, to: "2026-11-24" },
});
const GYM = gymPlan().next ?? planOccurrence();
const STRETCHING = stretchingPlan().period?.toActOn ?? planOccurrence();

function renderActions(
  occurrence = VACUUM,
  layout: ActionsLayout = "compact",
  onStartRoutine?: (routineId: number) => void,
  onDay?: CalendarDateText,
) {
  const onAct = vi.fn(() => Promise.resolve());
  render(
    <OccurrenceActionButtons
      occurrence={occurrence}
      today={PLANS_TODAY}
      onDay={onDay}
      layout={layout}
      onAct={onAct}
      onStartRoutine={onStartRoutine}
    />,
  );
  return onAct;
}

function shownControls(): (string | null)[] {
  return screen
    .getAllByRole("button")
    .map((button) => button.getAttribute("aria-label") ?? button.textContent);
}

function openMore(title: string): HTMLElement {
  fireEvent.click(
    screen.getByRole("button", { name: moreActionsLabel(title) }),
  );
  return screen.getByRole("menu", { name: moreActionsLabel(title) });
}

describe("the actions of an occurrence, every one visible", () => {
  it("shows Done, Another day, Decline and Postpone side by side", () => {
    renderActions(VACUUM, "full");

    expect(shownControls()).toEqual([
      "Done",
      "Mark Vacuum as done on another day",
      "Decline Vacuum",
      "Postpone Vacuum",
    ]);
    expect(screen.queryByRole("button", { name: /More actions/ })).toBeNull();
  });

  it("does not offer another day when the occurrence can only be done on its day", () => {
    renderActions(FIXED_DAY, "full");

    expect(shownControls()).toEqual([
      "Done",
      "Decline Vacuum",
      "Postpone Vacuum",
    ]);
  });

  it("offers Done, Another day and Decline for one time of a frequency, which cannot be postponed", () => {
    renderActions(STRETCHING, "full");

    expect(shownControls()).toEqual([
      "Done",
      "Mark Stretching as done on another day",
      "Decline Stretching",
    ]);
  });
});

describe("the day an occurrence is done on", () => {
  it("is today when no day is given", () => {
    const onAct = renderActions(STRETCHING, "full");

    fireEvent.click(screen.getByRole("button", { name: "Done" }));

    expect(onAct).toHaveBeenCalledWith({ action: "done", doneOn: PLANS_TODAY });
  });

  it("is the day given when it is inside the days allowed", () => {
    const onAct = renderActions(STRETCHING, "full", undefined, "2026-11-17");

    fireEvent.click(screen.getByRole("button", { name: "Done" }));

    expect(onAct).toHaveBeenCalledWith({
      action: "done",
      doneOn: "2026-11-17",
    });
  });

  it("is the last day allowed when the day given is outside them", () => {
    const onAct = renderActions(STRETCHING, "full", undefined, "2026-11-20");

    fireEvent.click(screen.getByRole("button", { name: "Done" }));

    expect(onAct).toHaveBeenCalledWith({ action: "done", doneOn: PLANS_TODAY });
  });

  it("is proposed first when another day is asked for, between the days allowed", () => {
    renderActions(STRETCHING, "full", undefined, "2026-11-17");

    fireEvent.click(
      screen.getByRole("button", {
        name: "Mark Stretching as done on another day",
      }),
    );
    const day = screen.getByLabelText("Done on");

    expect(day).toHaveValue("2026-11-17");
    expect(day).toHaveAttribute("min", WEEK_START);
    expect(day).toHaveAttribute("max", PLANS_TODAY);
  });
});

describe("the actions of an occurrence on a phone", () => {
  it("shows Done and puts Another day, Decline and Postpone under More", () => {
    renderActions();

    expect(shownControls()).toEqual(["Done", "More actions for Vacuum"]);
    expect(
      within(openMore("Vacuum"))
        .getAllByRole("menuitem")
        .map((item) => item.textContent),
    ).toEqual(["Another day", "Decline", "Postpone"]);
  });

  it("shows Done and puts Another day and Decline under More for one time of a frequency", () => {
    renderActions(STRETCHING);

    expect(shownControls()).toEqual(["Done", "More actions for Stretching"]);
    expect(
      within(openMore("Stretching"))
        .getAllByRole("menuitem")
        .map((item) => item.textContent),
    ).toEqual(["Another day", "Decline"]);
  });

  it("puts Start under More too, before the others", () => {
    renderActions(GYM, "compact", vi.fn());

    expect(shownControls()).toEqual(["Done", "More actions for Home routine"]);
    expect(
      within(openMore("Home routine"))
        .getAllByRole("menuitem")
        .map((item) => item.textContent),
    ).toEqual(["Start", "Decline", "Postpone"]);
  });

  it("starts the routine from the menu", () => {
    const onStartRoutine = vi.fn();
    renderActions(GYM, "compact", onStartRoutine);

    fireEvent.click(
      within(openMore("Home routine")).getByRole("menuitem", { name: "Start" }),
    );

    expect(onStartRoutine).toHaveBeenCalledWith(4);
  });

  it("marks done from the visible button", () => {
    const onAct = renderActions();

    fireEvent.click(screen.getByRole("button", { name: "Done" }));

    expect(onAct).toHaveBeenCalledWith({ action: "done", doneOn: PLANS_TODAY });
  });

  it("declines from the menu", () => {
    const onAct = renderActions();

    fireEvent.click(
      within(openMore("Vacuum")).getByRole("menuitem", { name: "Decline" }),
    );

    expect(onAct).toHaveBeenCalledWith({ action: "decline" });
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("opens the day to postpone to, and the day done, from the menu", () => {
    renderActions();

    fireEvent.click(
      within(openMore("Vacuum")).getByRole("menuitem", { name: "Postpone" }),
    );
    expect(screen.getByLabelText("Postpone to")).toHaveValue("2026-11-19");
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    fireEvent.click(
      within(openMore("Vacuum")).getByRole("menuitem", {
        name: "Another day",
      }),
    );
    expect(screen.getByLabelText("Done on")).toHaveValue(PLANS_TODAY);
  });

  it("keeps one or two actions visible, without a menu", () => {
    renderActions(
      planOccurrence({
        state: "done",
        doneOn: PLANS_TODAY,
        resolvedBy: "manual",
        actions: ["decline", "reset"],
      }),
    );

    expect(shownControls()).toEqual(["Decline Vacuum", "Undo for Vacuum"]);
  });

  it("keeps Undo visible on a settled occurrence, before Done", () => {
    renderActions(
      planOccurrence({
        state: "declined",
        declinedOn: PLANS_TODAY,
        resolvedBy: "manual",
        actions: ["done", "reset"],
        doneWithin: { from: "2026-11-16", to: PLANS_TODAY },
      }),
    );

    expect(shownControls()).toEqual([
      "Undo for Vacuum",
      "More actions for Vacuum",
    ]);
    expect(
      within(openMore("Vacuum"))
        .getAllByRole("menuitem")
        .map((item) => item.textContent),
    ).toEqual(["Done", "Another day"]);
  });

  it("keeps the first action visible when neither Undo nor Done is offered", () => {
    renderActions(
      planOccurrence({
        actions: ["decline", "postpone", "miss"],
        doneWithin: null,
      }),
    );

    expect(shownControls()).toEqual([
      "Decline Vacuum",
      "More actions for Vacuum",
    ]);
    expect(
      within(openMore("Vacuum"))
        .getAllByRole("menuitem")
        .map((item) => item.textContent),
    ).toEqual(["Postpone", "Not done"]);
  });
});

describe("the actions of an occurrence led by Done", () => {
  it("shows Done as the primary button and Postpone, and puts the others under More", () => {
    renderActions(VACUUM, "lead");

    expect(shownControls()).toEqual([
      "Done",
      "Postpone Vacuum",
      "More actions for Vacuum",
    ]);
    expect(screen.getByRole("button", { name: "Done" })).toHaveAttribute(
      "data-variant",
      "primary",
    );
    expect(
      within(openMore("Vacuum"))
        .getAllByRole("menuitem")
        .map((item) => item.textContent),
    ).toEqual(["Another day", "Decline"]);
  });

  it("puts Start under More with the others", () => {
    renderActions(GYM, "lead", vi.fn());

    expect(shownControls()).toEqual([
      "Done",
      "Postpone Home routine",
      "More actions for Home routine",
    ]);
    expect(
      within(openMore("Home routine"))
        .getAllByRole("menuitem")
        .map((item) => item.textContent),
    ).toEqual(["Start", "Decline"]);
  });

  it("marks done and postpones from the visible controls", () => {
    const onAct = renderActions(VACUUM, "lead");

    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(onAct).toHaveBeenCalledWith({ action: "done", doneOn: PLANS_TODAY });

    fireEvent.click(screen.getByRole("button", { name: "Postpone Vacuum" }));
    expect(screen.getByLabelText("Postpone to")).toBeInTheDocument();
  });

  it("shows Undo alone on a closed occurrence and the rest under More", () => {
    renderActions(
      planOccurrence({
        state: "declined",
        declinedOn: PLANS_TODAY,
        resolvedBy: "manual",
        actions: ["done", "reset"],
        doneWithin: { from: "2026-11-16", to: PLANS_TODAY },
      }),
      "lead",
    );

    expect(shownControls()).toEqual([
      "Undo for Vacuum",
      "More actions for Vacuum",
    ]);
    expect(
      within(openMore("Vacuum"))
        .getAllByRole("menuitem")
        .map((item) => item.textContent),
    ).toEqual(["Done", "Another day"]);
  });

  it("shows Undo without a menu when it is the only action", () => {
    renderActions(
      planOccurrence({
        state: "done",
        doneOn: PLANS_TODAY,
        resolvedBy: "manual",
        actions: ["reset"],
      }),
      "lead",
    );

    expect(shownControls()).toEqual(["Undo for Vacuum"]);
  });

  it("keeps the first action visible when neither Undo, Done nor Postpone is offered", () => {
    renderActions(
      planOccurrence({ actions: ["decline", "miss"], doneWithin: null }),
      "lead",
    );

    expect(shownControls()).toEqual([
      "Decline Vacuum",
      "More actions for Vacuum",
    ]);
  });
});
