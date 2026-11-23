import type { ReactElement } from "react";
import { formatDriveSpace, formatItemCount } from "../../style";
import { PaneSplitter, StatusBar, StatusBarItem } from "../../ui";
import { AddressBar } from "./AddressBar";
import { clipboardText } from "./clipboard";
import {
  ExplorerEntries,
  ExplorerNotices,
  type ExplorerPartProps,
} from "./ExplorerEntries";
import { DropHint, ExplorerOverlays } from "./ExplorerOverlays";
import { ExplorerToolbar } from "./ExplorerToolbar";
import styles from "./files.module.css";
import { NavigationPane } from "./NavigationPane";
import { PreviewPane } from "./PreviewPane";
import { selectionText } from "./status-summary";

export function DesktopExplorer({ explorer }: ExplorerPartProps): ReactElement {
  const { location, preferences, bounds, space } = explorer;
  return (
    <section
      className={styles["explorer"]}
      aria-label="Files"
      onKeyDown={(event) => {
        if (
          event.key === "Escape" &&
          explorer.clipboard !== null &&
          !event.defaultPrevented
        ) {
          explorer.clearClipboard();
        }
      }}
      {...explorer.dropHandlers}
    >
      <h1 className={styles["visuallyHidden"]}>Files</h1>
      <div className={styles["sheet"]}>
        <AddressBar
          location={location}
          canGoBack={explorer.canGoBack}
          canGoForward={explorer.canGoForward}
          canGoUp={explorer.canGoUp}
          pathEditing={explorer.pathEditing}
          pathError={explorer.pathError}
          hrefOf={explorer.hrefOf}
          onBack={explorer.goBack}
          onForward={explorer.goForward}
          onUp={explorer.goUp}
          onNavigate={explorer.go}
          onEditPath={explorer.editPath}
          onSubmitPath={explorer.submitPath}
          onCancelPath={explorer.closePath}
          onSearch={explorer.searchFor}
          onScope={explorer.searchIn}
        />
        <div className={styles["toolbarRow"]}>
          <ExplorerToolbar
            actions={explorer.available}
            order={explorer.order}
            preferences={preferences}
            inTrash={explorer.inTrash}
            trashCount={explorer.trashCount}
            onAction={explorer.toolbarAction}
            onSortMenu={explorer.chooseSort}
            onViewMenu={explorer.chooseView}
          />
        </div>
        <div className={styles["panes"]}>
          {preferences.navigation.shown && (
            <>
              <div
                className={styles["sidePane"]}
                style={{ width: preferences.navigation.width }}
              >
                <NavigationPane
                  pins={explorer.pins}
                  tree={explorer.tree}
                  currentFolder={
                    explorer.inTrash || explorer.searching
                      ? null
                      : location.path
                  }
                  inTrash={explorer.inTrash}
                  onOpenFolder={explorer.openFolder}
                  onToggleFolder={explorer.toggleFolder}
                  onOpenTrash={explorer.openTrash}
                  onFolderMenu={explorer.openTreeMenu}
                  onPinMenu={explorer.openPinMenu}
                  onDropOnFolder={explorer.moveInto}
                  onReorderPins={explorer.reorderPins}
                  onPasteInto={explorer.pasteInto}
                />
              </div>
              <PaneSplitter
                label="Resize the navigation pane"
                value={preferences.navigation.width}
                min={bounds.navigation.min}
                max={bounds.navigation.max}
                side="start"
                onChange={(width) => {
                  explorer.showPane("navigation", width);
                }}
                onCommit={(width) => {
                  explorer.keepPane("navigation", width);
                }}
              />
            </>
          )}
          <div
            className={styles["mainView"]}
            data-main-view="true"
            onContextMenu={explorer.openBlankMenu}
          >
            <ExplorerNotices explorer={explorer} />
            <ExplorerEntries explorer={explorer} />
            <DropHint explorer={explorer} />
          </div>
          {explorer.paneShown && (
            <>
              <PaneSplitter
                label="Resize the preview pane"
                value={preferences.preview.width}
                min={bounds.preview.min}
                max={bounds.preview.max}
                side="end"
                onChange={(width) => {
                  explorer.showPane("preview", width);
                }}
                onCommit={(width) => {
                  explorer.keepPane("preview", width);
                }}
              />
              <div
                className={styles["sidePane"]}
                style={{ width: preferences.preview.width }}
              >
                <PreviewPane
                  entry={explorer.paneEntry}
                  onOpen={explorer.openFullScreen}
                  onDownload={explorer.download}
                />
              </div>
            </>
          )}
        </div>
        <StatusBar label="Folder status">
          <StatusBarItem>{formatItemCount(explorer.itemCount)}</StatusBarItem>
          <StatusBarItem announced>
            {selectionText(explorer.chosen)}
          </StatusBarItem>
          <StatusBarItem announced>
            {clipboardText(explorer.clipboard)}
          </StatusBarItem>
          <StatusBarItem align="end">
            {space === null
              ? null
              : formatDriveSpace(space.freeBytes, space.totalBytes)}
          </StatusBarItem>
        </StatusBar>
      </div>
      <ExplorerOverlays explorer={explorer} />
    </section>
  );
}
