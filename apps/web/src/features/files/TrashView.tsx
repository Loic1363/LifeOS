import type { FilesTrashItem } from "@lifeos/contracts";
import type { ReactElement } from "react";
import { formatFileDate } from "../../style";
import { EmptySurface, Icon, InlineConfirm, LinkButton } from "../../ui";
import { kindGlyphs, sizeText } from "./file-kinds";
import { placeOf } from "./files-location";
import styles from "./files.module.css";

export interface TrashViewProps {
  items: readonly FilesTrashItem[];
  narrow: boolean;
  onRestore: (item: FilesTrashItem) => void;
  onDeletePermanently: (item: FilesTrashItem) => void;
}

export const EMPTY_TRASH = "The trash is empty";

function deletedText(item: FilesTrashItem): string {
  return formatFileDate(new Date(item.deletedAt));
}

function Actions({
  item,
  onRestore,
  onDeletePermanently,
}: Omit<TrashViewProps, "items" | "narrow"> & {
  item: FilesTrashItem;
}): ReactElement {
  return (
    <span className={styles["trashActions"]}>
      <LinkButton
        label={`Restore ${item.name}`}
        onClick={() => {
          onRestore(item);
        }}
      >
        Restore
      </LinkButton>
      <InlineConfirm
        action="Delete permanently"
        actionLabel={`Delete ${item.name} permanently`}
        question={`Delete “${item.name}” for good?`}
        confirm="Delete"
        onConfirm={() => {
          onDeletePermanently(item);
        }}
      />
    </span>
  );
}

export function TrashView({
  items,
  narrow,
  onRestore,
  onDeletePermanently,
}: TrashViewProps): ReactElement {
  if (items.length === 0) {
    return <EmptySurface message={EMPTY_TRASH} size="lg" />;
  }
  if (narrow) {
    return (
      <ul className={styles["narrowList"]} aria-label="Trash">
        {items.map((item) => (
          <li key={item.id} className={styles["trashCard"]}>
            <span className={styles["trashHead"]}>
              <span className={styles["kindIcon"]}>
                <Icon glyph={kindGlyphs[item.kind]} />
              </span>
              <span className={styles["narrowText"]}>
                <span className={styles["entryName"]}>{item.name}</span>
                <span className={styles["entryDetail"]}>
                  {`${placeOf(item.originalPath)} · ${deletedText(item)}`}
                </span>
              </span>
            </span>
            <Actions
              item={item}
              onRestore={onRestore}
              onDeletePermanently={onDeletePermanently}
            />
          </li>
        ))}
      </ul>
    );
  }
  return (
    <table className={styles["table"]} aria-label="Trash">
      <thead>
        <tr>
          <th scope="col" className={styles["headCell"]} data-column="name">
            Name
          </th>
          <th scope="col" className={styles["headCell"]}>
            Original place
          </th>
          <th scope="col" className={styles["headCell"]}>
            Deleted
          </th>
          <th scope="col" className={styles["headCell"]} data-column="size">
            Size
          </th>
          <th scope="col" className={styles["headCell"]}>
            <span className={styles["visuallyHidden"]}>Actions</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {items.map((item) => (
          <tr key={item.id} className={styles["row"]}>
            <td className={styles["nameCell"]}>
              <span className={styles["nameLine"]}>
                <span className={styles["kindIcon"]}>
                  <Icon glyph={kindGlyphs[item.kind]} />
                </span>
                <span className={styles["nameText"]}>
                  <span className={styles["entryName"]}>{item.name}</span>
                </span>
              </span>
            </td>
            <td className={styles["quietCell"]}>
              {placeOf(item.originalPath)}
            </td>
            <td className={styles["quietCell"]}>{deletedText(item)}</td>
            <td className={styles["quietCell"]} data-align="end">
              {sizeText(item)}
            </td>
            <td className={styles["quietCell"]} data-align="end">
              <Actions
                item={item}
                onRestore={onRestore}
                onDeletePermanently={onDeletePermanently}
              />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
