import type { FilesPin } from "@lifeos/contracts";
import { FolderIcon } from "@solar-icons/react/linear/folder";
import { PinIcon } from "@solar-icons/react/linear/pin";
import { TrashBinTrashIcon } from "@solar-icons/react/linear/trash-bin-trash";
import type { ReactElement } from "react";
import { Icon, type MenuPoint, type TreeNode, TreeView } from "../../ui";
import {
  carries,
  DRAGGED_PIN_TYPE,
  treeCommandOfKey,
} from "./entries-interaction";
import { usePathDrop } from "./entries-view";
import { pinsAfterDrop } from "./entry-menus";
import { fullPlaceOf, TRASH_LABEL } from "./files-location";
import styles from "./files.module.css";

export interface NavigationPaneProps {
  pins: readonly FilesPin[];
  tree: readonly TreeNode[];
  currentFolder: string | null;
  inTrash: boolean;
  onOpenFolder: (path: string) => void;
  onToggleFolder: (path: string, expanded: boolean) => void;
  onOpenTrash: () => void;
  onFolderMenu: (path: string, position: MenuPoint) => void;
  onPinMenu: (pin: FilesPin, position: MenuPoint) => void;
  onDropOnFolder: (folder: string, paths: readonly string[]) => void;
  onReorderPins: (pinIds: readonly number[]) => void;
  onPasteInto: (folder: string) => void;
}

export const QUICK_ACCESS_LABEL = "Quick access";
export const NO_PIN = "Right-click a folder to pin it here";

function belowOf(element: Element): MenuPoint {
  const box = element.getBoundingClientRect();
  return { x: box.left, y: box.bottom };
}

function isMenuKey(key: string, shiftKey: boolean): boolean {
  return key === "ContextMenu" || (key === "F10" && shiftKey);
}

export function NavigationPane({
  pins,
  tree,
  currentFolder,
  inTrash,
  onOpenFolder,
  onToggleFolder,
  onOpenTrash,
  onFolderMenu,
  onPinMenu,
  onDropOnFolder,
  onReorderPins,
  onPasteInto,
}: NavigationPaneProps): ReactElement {
  const drop = usePathDrop(onDropOnFolder);
  const pinDrop = usePathDrop(onDropOnFolder);

  return (
    <nav className={styles["navigationPane"]} aria-label="Navigation pane">
      <div className={styles["navigationScroll"]}>
        <h2 className={styles["paneHeading"]}>{QUICK_ACCESS_LABEL}</h2>
        {pins.length === 0 ? (
          <p className={styles["paneNote"]}>{NO_PIN}</p>
        ) : (
          <ul className={styles["pinList"]} aria-label={QUICK_ACCESS_LABEL}>
            {pins.map((pin) => {
              const folderDrop = pinDrop.handlersFor(pin.path);
              return (
                <li key={pin.id}>
                  <button
                    type="button"
                    className={styles["paneRow"]}
                    title={fullPlaceOf(pin.path)}
                    aria-current={
                      pin.path === currentFolder ? "page" : undefined
                    }
                    data-drop-target={pinDrop.target === pin.path}
                    draggable
                    onClick={() => {
                      onOpenFolder(pin.path);
                    }}
                    onContextMenu={(event) => {
                      event.preventDefault();
                      onPinMenu(pin, { x: event.clientX, y: event.clientY });
                    }}
                    onKeyDown={(event) => {
                      if (isMenuKey(event.key, event.shiftKey)) {
                        event.preventDefault();
                        onPinMenu(pin, belowOf(event.currentTarget));
                      }
                    }}
                    onDragStart={(event) => {
                      event.dataTransfer.setData(
                        DRAGGED_PIN_TYPE,
                        String(pin.id),
                      );
                      event.dataTransfer.effectAllowed = "move";
                    }}
                    onDragOver={(event) => {
                      if (carries(event.dataTransfer, DRAGGED_PIN_TYPE)) {
                        event.preventDefault();
                        event.dataTransfer.dropEffect = "move";
                      } else {
                        folderDrop.onDragOver(event);
                      }
                    }}
                    onDragLeave={folderDrop.onDragLeave}
                    onDrop={(event) => {
                      if (!carries(event.dataTransfer, DRAGGED_PIN_TYPE)) {
                        folderDrop.onDrop(event);
                        return;
                      }
                      event.preventDefault();
                      event.stopPropagation();
                      onReorderPins(
                        pinsAfterDrop(
                          pins,
                          Number(event.dataTransfer.getData(DRAGGED_PIN_TYPE)),
                          pin.id,
                        ),
                      );
                    }}
                  >
                    <span className={styles["paneGlyph"]}>
                      <Icon glyph={PinIcon} />
                    </span>
                    <span className={styles["paneLabel"]}>{pin.name}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        <h2 className={styles["paneHeading"]}>Drive</h2>
        <TreeView
          label="Folder tree"
          nodes={tree}
          glyph={FolderIcon}
          currentId={currentFolder}
          dropTargetId={drop.target}
          onOpen={onOpenFolder}
          onToggle={onToggleFolder}
          onMenu={onFolderMenu}
          dropHandlersFor={drop.handlersFor}
          onRowKeyDown={(path, event) => {
            if (treeCommandOfKey(event) === "paste") {
              event.preventDefault();
              onPasteInto(path);
            }
          }}
        />
      </div>
      <button
        type="button"
        className={styles["paneRow"]}
        data-foot="true"
        aria-current={inTrash ? "page" : undefined}
        onClick={onOpenTrash}
      >
        <span className={styles["paneGlyph"]}>
          <Icon glyph={TrashBinTrashIcon} />
        </span>
        <span className={styles["paneLabel"]}>{TRASH_LABEL}</span>
      </button>
    </nav>
  );
}
