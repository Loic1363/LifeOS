import { AddFolderIcon } from "@solar-icons/react/linear/add-folder";
import { ClipboardIcon } from "@solar-icons/react/linear/clipboard";
import { CopyIcon } from "@solar-icons/react/linear/copy";
import { EyeIcon } from "@solar-icons/react/linear/eye";
import { LockKeyholeIcon } from "@solar-icons/react/linear/lock-keyhole";
import { PanelRightIcon } from "@solar-icons/react/linear/panel-right";
import { PenIcon } from "@solar-icons/react/linear/pen";
import { ScissorsIcon } from "@solar-icons/react/linear/scissors";
import { SortVerticalIcon } from "@solar-icons/react/linear/sort-vertical";
import { TrashBinTrashIcon } from "@solar-icons/react/linear/trash-bin-trash";
import { UploadMinimalisticIcon } from "@solar-icons/react/linear/upload-minimalistic";
import { WidgetIcon } from "@solar-icons/react/linear/widget";
import type { ReactElement } from "react";
import {
  InlineConfirm,
  Toolbar,
  ToolbarButton,
  ToolbarMenu,
  ToolbarSeparator,
  ToolbarSpacer,
} from "../../ui";
import type { AvailableActions } from "./available-actions";
import type { EntryOrder } from "./entry-order";
import { sortEntries, viewEntries } from "./entry-menus";
import type { ViewPreferences } from "./view-preferences";

export type ToolbarAction =
  | "new-folder"
  | "upload"
  | "cut"
  | "copy"
  | "paste"
  | "rename"
  | "delete"
  | "preview-pane"
  | "show-hidden"
  | "lock"
  | "empty-trash";

export interface ExplorerToolbarProps {
  actions: AvailableActions;
  order: EntryOrder;
  preferences: ViewPreferences;
  inTrash: boolean;
  trashCount: number;
  onAction: (action: ToolbarAction) => void;
  onSortMenu: (id: string) => void;
  onViewMenu: (id: string) => void;
}

export function ExplorerToolbar({
  actions,
  order,
  preferences,
  inTrash,
  trashCount,
  onAction,
  onSortMenu,
  onViewMenu,
}: ExplorerToolbarProps): ReactElement {
  const run = (action: ToolbarAction) => (): void => {
    onAction(action);
  };
  return (
    <Toolbar label="Files actions">
      <ToolbarButton
        glyph={AddFolderIcon}
        label="New folder"
        showLabel
        disabled={!actions.newFolder}
        onClick={run("new-folder")}
      />
      <ToolbarButton
        glyph={UploadMinimalisticIcon}
        label="Upload"
        showLabel
        disabled={!actions.upload}
        onClick={run("upload")}
      />
      <ToolbarSeparator />
      <ToolbarButton
        glyph={ScissorsIcon}
        label="Cut"
        disabled={!actions.cut}
        onClick={run("cut")}
      />
      <ToolbarButton
        glyph={CopyIcon}
        label="Copy"
        disabled={!actions.copy}
        onClick={run("copy")}
      />
      <ToolbarButton
        glyph={ClipboardIcon}
        label="Paste"
        disabled={!actions.paste}
        onClick={run("paste")}
      />
      <ToolbarButton
        glyph={PenIcon}
        label="Rename"
        disabled={!actions.rename}
        onClick={run("rename")}
      />
      <ToolbarButton
        glyph={TrashBinTrashIcon}
        label="Delete"
        tone="danger"
        disabled={!actions.remove}
        onClick={run("delete")}
      />
      <ToolbarSeparator />
      <ToolbarMenu
        glyph={SortVerticalIcon}
        label="Sort"
        entries={sortEntries(order)}
        disabled={inTrash}
        onChoose={onSortMenu}
      />
      <ToolbarMenu
        glyph={WidgetIcon}
        label="View"
        entries={viewEntries(preferences.layout, preferences.navigation.shown)}
        onChoose={onViewMenu}
      />
      <ToolbarButton
        glyph={PanelRightIcon}
        label="Preview pane"
        showLabel
        pressed={preferences.preview.shown}
        disabled={inTrash}
        onClick={run("preview-pane")}
      />
      <ToolbarButton
        glyph={EyeIcon}
        label="Show hidden"
        showLabel
        pressed={preferences.showHidden}
        disabled={inTrash}
        onClick={run("show-hidden")}
      />
      <ToolbarSpacer />
      {inTrash && trashCount > 0 && (
        <InlineConfirm
          action="Empty trash"
          question="Delete everything in the trash for good?"
          confirm="Empty trash"
          onConfirm={run("empty-trash")}
        />
      )}
      <ToolbarButton
        glyph={LockKeyholeIcon}
        label="Lock now"
        showLabel
        onClick={run("lock")}
      />
    </Toolbar>
  );
}
