import type { Plan } from "@lifeos/contracts";
import { AddIcon } from "@solar-icons/react/linear/add";
import { ChecklistMinimalisticIcon } from "@solar-icons/react/linear/checklist-minimalistic";
import { useState, type ReactElement } from "react";
import { usePlanActions, usePlans } from "../../data";
import {
  Button,
  EmptySurface,
  Icon,
  LinkButton,
  PageHeader,
  SectionTabs,
} from "../../ui";
import { LoadFailure } from "../areas/LoadFailure";
import { OccurrenceActions } from "./OccurrenceActions";
import { PlanPanel } from "./PlanPanel";
import { PlanSheet } from "./PlanSheet";
import { PlanStatistics } from "./PlanStatistics";
import styles from "./plans.module.css";
import {
  NO_PLAN_YET,
  archivedLine,
  archivedPlans,
  planGroups,
  plansSummary,
} from "./plan-view";

export const PLAN_VIEWS = ["plans", "statistics"] as const;

export type PlansView = (typeof PLAN_VIEWS)[number];

export type PlanPanelTarget =
  { readonly kind: "new" } | { readonly kind: "edit"; readonly planId: number };

export interface PlansPageProps {
  view: PlansView;
  panel: PlanPanelTarget | null;
  viewPaths: Readonly<Record<PlansView, string>>;
  onView: (view: PlansView) => void;
  onPanel: (panel: PlanPanelTarget | null) => void;
  onStartRoutine?: (routineId: number) => void;
}

export const RESTORE_FAILED = "The routine couldn't be restored.";

interface ArchivedProps {
  plans: readonly Plan[];
}

function ArchivedPlans({ plans }: ArchivedProps): ReactElement | null {
  const actions = usePlanActions();
  const [failed, setFailed] = useState(false);
  if (plans.length === 0) {
    return null;
  }
  const restore = async (planId: number): Promise<void> => {
    setFailed(false);
    try {
      await actions.setStatus(planId, "active");
    } catch {
      setFailed(true);
    }
  };
  return (
    <section className={styles["archived"]} aria-labelledby="archived-plans">
      <h2 id="archived-plans" className={styles["sectionLabel"]}>
        Archived
      </h2>
      {failed && (
        <p className={styles["failure"]} role="alert">
          {RESTORE_FAILED}
        </p>
      )}
      <ul className={styles["archivedList"]}>
        {plans.map((plan) => (
          <li key={plan.id} className={styles["archivedRow"]}>
            <span className={styles["archivedName"]}>{plan.name}</span>
            <span className={styles["note"]}>{archivedLine(plan)}</span>
            <LinkButton
              label={`Restore ${plan.name}`}
              onClick={() => {
                void restore(plan.id);
              }}
            >
              Restore
            </LinkButton>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function PlansPage({
  view,
  panel,
  viewPaths,
  onView,
  onPanel,
  onStartRoutine,
}: PlansPageProps): ReactElement {
  const plans = usePlans();
  const { data } = plans;
  const today = data?.today;
  const groups = data === undefined ? [] : planGroups(data.plans, data.today);
  const archived = data === undefined ? [] : archivedPlans(data.plans);
  const edited =
    panel?.kind === "edit"
      ? (data?.plans.find((plan) => plan.id === panel.planId) ?? null)
      : null;
  const panelOpen =
    today !== undefined &&
    panel !== null &&
    (panel.kind === "new" || edited !== null);

  return (
    <div className={styles["page"]}>
      <PageHeader
        icon={<Icon glyph={ChecklistMinimalisticIcon} />}
        title="Routines"
        actions={
          <Button
            variant="primary"
            icon={<Icon glyph={AddIcon} />}
            disabled={data === undefined}
            onClick={() => {
              onPanel({ kind: "new" });
            }}
          >
            New routine
          </Button>
        }
      >
        {data !== undefined && (
          <p className={styles["summary"]}>
            {plansSummary(data.plans, data.today)}
          </p>
        )}
      </PageHeader>
      <SectionTabs
        label="Routines"
        tabs={[
          { key: "plans", label: "Routines", href: viewPaths.plans },
          {
            key: "statistics",
            label: "Statistics",
            href: viewPaths.statistics,
          },
        ]}
        current={view}
        onFollow={(key) => {
          const followed = PLAN_VIEWS.find((candidate) => candidate === key);
          if (followed !== undefined) {
            onView(followed);
          }
        }}
      />
      <LoadFailure queries={[plans]} message="Couldn't load the routines" />
      {view === "statistics" && <PlanStatistics />}
      {view === "plans" && data !== undefined && today !== undefined && (
        <>
          {groups.length === 0 && (
            <EmptySurface message={NO_PLAN_YET} size="lg" />
          )}
          {groups.length > 0 && (
            <PlanSheet
              groups={groups}
              onEdit={(planId) => {
                onPanel({ kind: "edit", planId });
              }}
              actionsOf={(occurrence) => (
                <OccurrenceActions
                  occurrence={occurrence}
                  today={today}
                  onStartRoutine={onStartRoutine}
                />
              )}
            />
          )}
          <ArchivedPlans plans={archived} />
        </>
      )}
      {panelOpen && (
        <PlanPanel
          key={panel.kind === "edit" ? panel.planId : "new"}
          plan={panel.kind === "edit" ? edited : null}
          today={today}
          onClose={() => {
            onPanel(null);
          }}
        />
      )}
    </div>
  );
}
