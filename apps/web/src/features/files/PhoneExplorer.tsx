import type { ReactElement } from "react";
import {
  formatDriveSpace,
  formatItemCount,
  formatSelectedCount,
} from "../../style";
import { Button, LinkButton } from "../../ui";
import {
  ExplorerEntries,
  ExplorerNotices,
  type ExplorerPartProps,
} from "./ExplorerEntries";
import { DropHint, ExplorerOverlays } from "./ExplorerOverlays";
import styles from "./files.module.css";
import { ItemSheet } from "./ItemSheet";
import { NameForm } from "./NameForm";
import { PhoneHeader } from "./PhoneHeader";
import { PhoneMoreSheet } from "./PhoneMoreSheet";
import type { EditedName, NameEditing } from "./use-name-editing";

interface PhoneNameFormProps {
  edited: EditedName;
  naming: NameEditing;
}

function PhoneNameForm({ edited, naming }: PhoneNameFormProps): ReactElement {
  const renamed = edited.kind === "rename" ? edited.entry : null;
  return (
    <NameForm
      key={renamed?.path ?? "new-folder"}
      label={renamed === null ? "New folder" : `Rename ${renamed.name}`}
      fieldLabel={renamed === null ? "Folder name" : "New name"}
      initialName={renamed?.name ?? ""}
      submitLabel={renamed === null ? "Create" : "Rename"}
      error={naming.error}
      busy={naming.saving}
      onSubmit={naming.submit}
      onCancel={naming.cancel}
    />
  );
}

export function PhoneExplorer({ explorer }: ExplorerPartProps): ReactElement {
  const { chosen, space, editedOnThePhone } = explorer;
  const foot = [
    formatItemCount(explorer.itemCount),
    ...(space === null
      ? []
      : [formatDriveSpace(space.freeBytes, space.totalBytes)]),
  ].join(" · ");
  return (
    <section
      className={styles["browser"]}
      aria-label="Files"
      {...explorer.dropHandlers}
    >
      <h1 className={styles["visuallyHidden"]}>Files</h1>
      <PhoneHeader
        location={explorer.location}
        pins={explorer.pins}
        canGoUp={explorer.canGoUp}
        hrefOf={explorer.hrefOf}
        onUp={explorer.goUp}
        onNavigate={explorer.go}
        onOpenFolder={explorer.openFolder}
        onSearch={explorer.searchFor}
        onScope={explorer.searchIn}
        onMore={explorer.openMore}
      />
      {editedOnThePhone !== null && (
        <PhoneNameForm edited={editedOnThePhone} naming={explorer.naming} />
      )}
      <ExplorerNotices explorer={explorer} />
      <div className={styles["entries"]}>
        <ExplorerEntries explorer={explorer} />
      </div>
      <p className={styles["phoneFoot"]}>{foot}</p>
      <DropHint explorer={explorer} />
      {!explorer.inTrash && chosen.length > 0 && (
        <div
          className={styles["phoneSelection"]}
          role="toolbar"
          aria-label="Selection"
        >
          <span className={styles["selectionCount"]} aria-live="polite">
            {formatSelectedCount(chosen.length)}
          </span>
          <Button
            variant="primary"
            onClick={() => {
              explorer.openSheet(chosen);
            }}
          >
            Actions
          </Button>
          <LinkButton onClick={explorer.clearSelection}>Clear</LinkButton>
        </div>
      )}
      <ItemSheet
        entries={explorer.sheetEntries}
        pinnedPaths={explorer.pinnedPaths}
        onAction={explorer.actFromSheet}
        onClose={explorer.closeSheet}
      />
      <PhoneMoreSheet
        open={explorer.moreOpen}
        actions={explorer.available}
        order={explorer.order}
        showHidden={explorer.preferences.showHidden}
        inTrash={explorer.inTrash}
        trashCount={explorer.trashCount}
        onAction={explorer.phoneAction}
        onOrder={explorer.sortFromThePhone}
        onClose={explorer.closeMore}
      />
      <ExplorerOverlays explorer={explorer} />
    </section>
  );
}
