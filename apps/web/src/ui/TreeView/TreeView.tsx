import { AltArrowDownIcon } from "@solar-icons/react/linear/alt-arrow-down";
import { AltArrowRightIcon } from "@solar-icons/react/linear/alt-arrow-right";
import {
  useRef,
  useState,
  type CSSProperties,
  type DragEvent,
  type KeyboardEvent,
  type ReactElement,
} from "react";
import type { MenuPoint } from "../ContextMenu/ContextMenu";
import { Icon, type IconGlyph } from "../Icon/Icon";
import { useTheme } from "../theme/ThemeProvider";
import { stepOfKey, type TreeNode, visibleRows } from "./tree-rows";
import styles from "./TreeView.module.css";

export interface TreeDropHandlers {
  onDragOver?: (event: DragEvent<HTMLElement>) => void;
  onDragLeave?: (event: DragEvent<HTMLElement>) => void;
  onDrop?: (event: DragEvent<HTMLElement>) => void;
}

export interface TreeViewProps {
  label: string;
  nodes: readonly TreeNode[];
  glyph: IconGlyph;
  currentId: string | null;
  dropTargetId?: string | null;
  onOpen: (id: string) => void;
  onToggle: (id: string, expanded: boolean) => void;
  onMenu?: (id: string, position: MenuPoint) => void;
  dropHandlersFor?: (id: string) => TreeDropHandlers;
  onRowKeyDown?: (id: string, event: KeyboardEvent<HTMLElement>) => void;
}

const MENU_KEYS: readonly string[] = ["ContextMenu"];

const INDENT_STEPS_PER_LEVEL = 4;

function indentOf(level: number, spacingUnitPx: number): CSSProperties {
  return {
    paddingInlineStart:
      spacingUnitPx * (1 + INDENT_STEPS_PER_LEVEL * (level - 1)),
  };
}

function belowTheRow(element: HTMLElement): MenuPoint {
  const box = element.getBoundingClientRect();
  return { x: box.left, y: box.bottom };
}

export function TreeView({
  label,
  nodes,
  glyph,
  currentId,
  dropTargetId = null,
  onOpen,
  onToggle,
  onMenu,
  dropHandlersFor,
  onRowKeyDown,
}: TreeViewProps): ReactElement {
  const tree = useRef<HTMLUListElement>(null);
  const { spacingUnitPx } = useTheme().scale;
  const rows = visibleRows(nodes);
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const known = (id: string | null): boolean =>
    rows.some((row) => row.node.id === id);
  const tabStop = known(focusedId)
    ? focusedId
    : known(currentId)
      ? currentId
      : (rows[0]?.node.id ?? null);

  const focusRow = (id: string): void => {
    setFocusedId(id);
    tree.current
      ?.querySelector<HTMLElement>(`[data-tree-id="${CSS.escape(id)}"]`)
      ?.focus();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLUListElement>): void => {
    const row =
      event.target instanceof HTMLElement
        ? event.target.closest<HTMLElement>("[data-tree-id]")
        : null;
    const rowId = row?.getAttribute("data-tree-id") ?? tabStop;
    if (rowId !== null) {
      onRowKeyDown?.(rowId, event);
      if (event.defaultPrevented) {
        return;
      }
    }
    if (
      (MENU_KEYS.includes(event.key) ||
        (event.key === "F10" && event.shiftKey)) &&
      rowId !== null &&
      row !== null
    ) {
      event.preventDefault();
      onMenu?.(rowId, belowTheRow(row));
      return;
    }
    const step = stepOfKey(event.key, rows, rowId);
    if (step === null) {
      return;
    }
    event.preventDefault();
    if (step.kind === "focus") {
      focusRow(step.id);
    } else if (step.kind === "toggle") {
      onToggle(step.id, step.expanded);
    } else {
      onOpen(step.id);
    }
  };

  return (
    <ul
      ref={tree}
      className={styles["tree"]}
      role="tree"
      aria-label={label}
      onKeyDown={onKeyDown}
    >
      {rows.map(({ node, level }) => (
        <li
          key={node.id}
          className={styles["row"]}
          role="treeitem"
          aria-level={level}
          aria-expanded={node.expandable ? node.expanded : undefined}
          aria-selected={node.id === currentId}
          aria-current={node.id === currentId ? "page" : undefined}
          data-tree-id={node.id}
          data-drop-target={node.id === dropTargetId}
          style={indentOf(level, spacingUnitPx)}
          tabIndex={node.id === tabStop ? 0 : -1}
          onFocus={() => {
            setFocusedId(node.id);
          }}
          onClick={() => {
            onOpen(node.id);
          }}
          onContextMenu={(event) => {
            if (onMenu !== undefined) {
              event.preventDefault();
              onMenu(node.id, { x: event.clientX, y: event.clientY });
            }
          }}
          {...dropHandlersFor?.(node.id)}
        >
          {node.expandable ? (
            <button
              type="button"
              className={styles["twisty"]}
              tabIndex={-1}
              aria-label={`${node.expanded ? "Collapse" : "Expand"} ${node.label}`}
              onClick={(event) => {
                event.stopPropagation();
                onToggle(node.id, !node.expanded);
              }}
            >
              <Icon
                glyph={node.expanded ? AltArrowDownIcon : AltArrowRightIcon}
                size="sm"
              />
            </button>
          ) : (
            <span className={styles["twisty"]} aria-hidden="true" />
          )}
          <span className={styles["glyph"]}>
            <Icon glyph={glyph} />
          </span>
          <span className={styles["label"]}>{node.label}</span>
        </li>
      ))}
    </ul>
  );
}
