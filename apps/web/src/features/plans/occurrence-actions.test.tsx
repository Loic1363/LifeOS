import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  OccurrenceActionButtons,
  moreActionsLabel,
  type ActionsLayout,
} from "./OccurrenceActions";
import {
  PLANS_TODAY,
  gymPlan,
  planOccurrence,
  vacuumPlan,
} from "./plan-samples";

const VACUUM = vacuumPlan().next ?? planOccurrence();
const GYM = gymPlan().next ?? planOccurrence();

function renderActions(
  occurrence = VACUUM,
  layout: ActionsLayout = "compact",
  onStartRoutine?: (routineId: number) => void,
) {
  const onAct = vi.fn(() => Promise.resolve());
  render(
    <OccurrenceActionButtons
      occurrence={occurrence}
      today={PLANS_TODAY}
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
