import { AddFolderIcon } from "@solar-icons/react/linear/add-folder";
import { CopyIcon } from "@solar-icons/react/linear/copy";
import { DownloadMinimalisticIcon } from "@solar-icons/react/linear/download-minimalistic";
import { EyeIcon } from "@solar-icons/react/linear/eye";
import { FolderIcon } from "@solar-icons/react/linear/folder";
import { PenIcon } from "@solar-icons/react/linear/pen";
import { PinIcon } from "@solar-icons/react/linear/pin";
import { ScissorsIcon } from "@solar-icons/react/linear/scissors";
import { PanelRightIcon } from "@solar-icons/react/linear/panel-right";
import { SortVerticalIcon } from "@solar-icons/react/linear/sort-vertical";
import { TrashBinTrashIcon } from "@solar-icons/react/linear/trash-bin-trash";
import { useRef, useState, type ReactElement } from "react";
import {
  BottomSheet,
  Breadcrumb,
  Button,
  Checkbox,
  ContextMenu,
  FullScreenViewer,
  Icon,
  PaneSplitter,
  PasswordField,
  PathBar,
  StatusBar,
  StatusBarItem,
  Toolbar,
  ToolbarButton,
  ToolbarMenu,
  ToolbarSeparator,
  ToolbarSpacer,
  TreeView,
  useTheme,
  type MenuEntry,
  type MenuPoint,
  type TreeNode,
} from "../../ui";
import { GuideGroup, GuideSection } from "./guide-layout";
import styles from "./style-guide.module.css";

const SAMPLE_TRAIL = [
  { label: "Files", href: "#files" },
  { label: "Photos", href: "#files-photos" },
  { label: "2026", href: "#files-photos-2026" },
];

const SAMPLE_MENU: readonly MenuEntry[] = [
  { kind: "action", id: "open", label: "Open", glyph: FolderIcon },
  { kind: "separator", id: "before-clipboard" },
  {
    kind: "action",
    id: "cut",
    label: "Cut",
    glyph: ScissorsIcon,
    hint: "Ctrl+X",
  },
  {
    kind: "action",
    id: "copy",
    label: "Copy",
    glyph: CopyIcon,
    hint: "Ctrl+C",
  },
  {
    kind: "action",
    id: "paste",
    label: "Paste",
    hint: "Ctrl+V",
    disabled: true,
  },
  { kind: "action", id: "rename", label: "Rename", glyph: PenIcon, hint: "F2" },
  { kind: "action", id: "pin", label: "Pin to Quick access", glyph: PinIcon },
  { kind: "separator", id: "before-delete" },
  {
    kind: "action",
    id: "delete",
    label: "Delete",
    glyph: TrashBinTrashIcon,
    tone: "danger",
  },
];

const SORT_COLUMNS = ["Name", "Date modified", "Type", "Size"] as const;

const ignore = (): void => undefined;

function BreadcrumbSample(): ReactElement {
  return (
    <div className={styles["column"]}>
      <Breadcrumb
        label="Sample folders"
        items={SAMPLE_TRAIL}
        onFollow={ignore}
      />
      <Breadcrumb
        label="Sample folders, compact"
        items={SAMPLE_TRAIL}
        size="md"
        onFollow={ignore}
      />
    </div>
  );
}

function PasswordSample(): ReactElement {
  const [password, setPassword] = useState("");
  return (
    <div className={styles["row"]}>
      <PasswordField
        label="Sample password"
        value={password}
        purpose="current"
        hint="Typed characters are hidden"
        onChange={setPassword}
      />
      <PasswordField
        label="Sample refused password"
        value="wrong"
        purpose="current"
        error="The password is not correct"
        onChange={ignore}
      />
    </div>
  );
}

function OverlaySamples(): ReactElement {
  const [sheet, setSheet] = useState(false);
  const [viewer, setViewer] = useState(false);
  return (
    <div className={styles["row"]}>
      <Button
        onClick={() => {
          setSheet(true);
        }}
      >
        Open the sample sheet
      </Button>
      <Button
        onClick={() => {
          setViewer(true);
        }}
      >
        Open the sample viewer
      </Button>
      <BottomSheet
        open={sheet}
        label="Sample actions"
        heading="Groceries.txt"
        onClose={() => {
          setSheet(false);
        }}
      >
        <Button
          onClick={() => {
            setSheet(false);
          }}
        >
          Close the sample sheet
        </Button>
      </BottomSheet>
      {viewer && (
        <FullScreenViewer
          label="Sample preview"
          title="Groceries.txt"
          detail="Text · 33 B"
          actions={
            <Button
              icon={<Icon glyph={DownloadMinimalisticIcon} />}
              onClick={ignore}
            >
              Download
            </Button>
          }
          onClose={() => {
            setViewer(false);
          }}
        >
          <p className={styles["sampleNote"]}>Milk, bread, coffee</p>
        </FullScreenViewer>
      )}
    </div>
  );
}

function CheckboxSample(): ReactElement {
  const [checked, setChecked] = useState(true);
  return (
    <div className={styles["row"]}>
      <Checkbox
        label="Sample selected row"
        checked={checked}
        onChange={setChecked}
      />
      <Checkbox label="Sample row" checked={false} onChange={ignore} />
      <Checkbox
        label="Sample partial selection"
        checked={false}
        indeterminate
        onChange={ignore}
      />
      <Checkbox
        label="Sample disabled row"
        checked={false}
        disabled
        onChange={ignore}
      />
    </div>
  );
}

function ContextMenuSample(): ReactElement {
  const [position, setPosition] = useState<MenuPoint | null>(null);
  const [chosen, setChosen] = useState("Nothing chosen yet");
  const anchor = useRef<HTMLSpanElement>(null);
  return (
    <div className={styles["row"]}>
      <span ref={anchor}>
        <Button
          onClick={() => {
            const box = anchor.current?.getBoundingClientRect();
            setPosition({ x: box?.left ?? 0, y: box?.bottom ?? 0 });
          }}
        >
          Open the sample menu
        </Button>
      </span>
      <p className={styles["sampleNote"]}>{chosen}</p>
      {position !== null && (
        <ContextMenu
          label="Sample actions for a folder"
          position={position}
          entries={SAMPLE_MENU}
          onChoose={(id) => {
            setChosen(`Chosen: ${id}`);
          }}
          onClose={() => {
            setPosition(null);
          }}
        />
      )}
    </div>
  );
}

function ToolbarSample(): ReactElement {
  const [sort, setSort] = useState<string>("Name");
  const [previewShown, setPreviewShown] = useState(true);
  const [hiddenShown, setHiddenShown] = useState(false);
  return (
    <Toolbar label="Sample file actions">
      <ToolbarButton
        glyph={AddFolderIcon}
        label="New folder"
        showLabel
        onClick={ignore}
      />
      <ToolbarSeparator />
      <ToolbarButton glyph={ScissorsIcon} label="Cut" onClick={ignore} />
      <ToolbarButton glyph={CopyIcon} label="Copy" onClick={ignore} />
      <ToolbarButton glyph={PenIcon} label="Rename" disabled onClick={ignore} />
      <ToolbarButton
        glyph={TrashBinTrashIcon}
        label="Delete"
        tone="danger"
        onClick={ignore}
      />
      <ToolbarSeparator />
      <ToolbarMenu
        glyph={SortVerticalIcon}
        label="Sort"
        entries={SORT_COLUMNS.map((column) => ({
          kind: "action",
          id: column,
          label: column,
          checked: column === sort,
        }))}
        onChoose={setSort}
      />
      <ToolbarButton
        glyph={PanelRightIcon}
        label="Preview pane"
        showLabel
        pressed={previewShown}
        onClick={() => {
          setPreviewShown(!previewShown);
        }}
      />
      <ToolbarButton
        glyph={EyeIcon}
        label="Show hidden"
        showLabel
        pressed={hiddenShown}
        onClick={() => {
          setHiddenShown(!hiddenShown);
        }}
      />
      <ToolbarSpacer />
    </Toolbar>
  );
}

function sampleFolder(
  id: string,
  label: string,
  expanded: ReadonlySet<string>,
  children: readonly TreeNode[] = [],
): TreeNode {
  return {
    id,
    label,
    expandable: children.length > 0,
    expanded: expanded.has(id),
    children,
  };
}

function TreeSample(): ReactElement {
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(
    new Set(["files", "photos"]),
  );
  const [current, setCurrent] = useState("2026");
  const nodes = [
    sampleFolder("files", "Files", expanded, [
      sampleFolder("documents", "Documents", expanded),
      sampleFolder("photos", "Photos", expanded, [
        sampleFolder("2026", "2026", expanded),
        sampleFolder("2027", "2027", expanded),
      ]),
      sampleFolder("videos", "Videos", expanded),
    ]),
  ];
  return (
    <div className={styles["paneSample"]}>
      <TreeView
        label="Sample folders"
        nodes={nodes}
        glyph={FolderIcon}
        currentId={current}
        onOpen={setCurrent}
        onToggle={(id, open) => {
          const next = new Set(expanded);
          if (open) {
            next.add(id);
          } else {
            next.delete(id);
          }
          setExpanded(next);
        }}
      />
    </div>
  );
}

function SplitterSample(): ReactElement {
  const { sizesPx } = useTheme().scale;
  const [width, setWidth] = useState(sizesPx.fileNavigation);
  return (
    <div className={styles["splitSample"]}>
      <div className={styles["splitPane"]} style={{ width }}>
        <p className={styles["sampleNote"]}>{`${String(width)} px`}</p>
      </div>
      <PaneSplitter
        label="Resize the sample pane"
        value={width}
        min={sizesPx.fileNavigationMin}
        max={sizesPx.fileNavigationMax}
        side="start"
        onChange={setWidth}
      />
      <div className={styles["splitRest"]}>
        <p className={styles["sampleNote"]}>
          Drag the line, or focus it and use the arrow keys
        </p>
      </div>
    </div>
  );
}

function PathSample({ refused }: { refused: boolean }): ReactElement {
  const [editing, setEditing] = useState(refused);
  return (
    <PathBar
      label={refused ? "Sample refused path" : "Sample path"}
      items={SAMPLE_TRAIL}
      path={refused ? "Photos/2030" : "Photos/2026"}
      editing={editing}
      error={refused ? "No folder at “Photos/2030”" : null}
      onFollow={ignore}
      onEdit={() => {
        setEditing(true);
      }}
      onSubmit={() => {
        setEditing(refused);
      }}
      onCancel={() => {
        setEditing(refused);
      }}
    />
  );
}

export function FilesSection(): ReactElement {
  return (
    <GuideSection
      title="Files explorer"
      description="The parts of the Files page: an address bar, a toolbar, a folder tree, resizable panes, check boxes, menus and a status bar, with the overlays of the phone layout."
    >
      <GuideGroup label="Breadcrumb · page size, compact size for the address bar">
        <BreadcrumbSample />
      </GuideGroup>
      <GuideGroup label="PathBar · the trail, an editable path on a click on its empty part">
        <div className={styles["column"]}>
          <PathSample refused={false} />
        </div>
      </GuideGroup>
      <GuideGroup label="PathBar · a refused path explained under the field">
        <div className={styles["pathErrorSample"]}>
          <PathSample refused />
        </div>
      </GuideGroup>
      <GuideGroup label="Toolbar · labelled and icon buttons, disabled, danger, a menu, two switched buttons">
        <ToolbarSample />
      </GuideGroup>
      <GuideGroup label="Checkbox · checked, unchecked, partial, disabled">
        <CheckboxSample />
      </GuideGroup>
      <GuideGroup label="ContextMenu · actions with their shortcut, a disabled action, a danger action">
        <ContextMenuSample />
      </GuideGroup>
      <GuideGroup label="TreeView · folders loaded on demand, the current one marked">
        <TreeSample />
      </GuideGroup>
      <GuideGroup label="PaneSplitter · resizes the pane beside it between two widths">
        <SplitterSample />
      </GuideGroup>
      <GuideGroup label="StatusBar · counts at the left, the drive at the right">
        <div className={styles["statusSample"]}>
          <StatusBar label="Sample folder status">
            <StatusBarItem>7 items</StatusBarItem>
            <StatusBarItem announced>2 selected · 1.2 MB</StatusBarItem>
            <StatusBarItem>2 items to move</StatusBarItem>
            <StatusBarItem align="end">213 GB free of 930 GB</StatusBarItem>
          </StatusBar>
        </div>
      </GuideGroup>
      <GuideGroup label="PasswordField · with a hint, with an error">
        <PasswordSample />
      </GuideGroup>
      <GuideGroup label="BottomSheet and FullScreenViewer · the two overlays of Files">
        <OverlaySamples />
      </GuideGroup>
    </GuideSection>
  );
}
