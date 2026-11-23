import {
  FILES_TEXT_PREVIEW_MAX_BYTES,
  type FilesEntry,
} from "@lifeos/contracts";
import { DownloadMinimalisticIcon } from "@solar-icons/react/linear/download-minimalistic";
import { useState, type ReactElement } from "react";
import { fileContentUrl, useFileText } from "../../data";
import { Button, FullScreenViewer, Icon } from "../../ui";
import { detailText, kindGlyphs, kindLabels } from "./file-kinds";
import styles from "./files.module.css";

export interface FileViewerProps {
  entry: FilesEntry;
  onDownload: (entry: FilesEntry) => void;
  onPrevious?: (() => void) | undefined;
  onNext?: (() => void) | undefined;
  onClose: () => void;
}

const LOADING = "Loading…";
const NO_PREVIEW = "No preview for this file";
const TOO_LARGE_FOR_PREVIEW = "Too large to preview here";

interface SummaryProps {
  entry: FilesEntry;
  note: string;
  onDownload: (entry: FilesEntry) => void;
}

function Summary({ entry, note, onDownload }: SummaryProps): ReactElement {
  return (
    <div className={styles["summary"]}>
      <span className={styles["summaryGlyph"]}>
        <Icon glyph={kindGlyphs[entry.kind]} />
      </span>
      <p className={styles["summaryName"]}>{entry.name}</p>
      <p className={styles["entryDetail"]}>
        {`${kindLabels[entry.kind]} · ${detailText(entry)}`}
      </p>
      <p className={styles["entryDetail"]}>{note}</p>
      <Button
        variant="primary"
        icon={<Icon glyph={DownloadMinimalisticIcon} />}
        onClick={() => {
          onDownload(entry);
        }}
      >
        Download
      </Button>
    </div>
  );
}

function TextPreview({ entry, note, onDownload }: SummaryProps): ReactElement {
  const fits = (entry.size ?? 0) <= FILES_TEXT_PREVIEW_MAX_BYTES;
  const text = useFileText(fits ? entry.path : null);
  if (!fits) {
    return (
      <Summary
        entry={entry}
        note={TOO_LARGE_FOR_PREVIEW}
        onDownload={onDownload}
      />
    );
  }
  if (text.isError) {
    return <Summary entry={entry} note={note} onDownload={onDownload} />;
  }
  return (
    <pre className={styles["textPreview"]} tabIndex={0}>
      {text.data?.text ?? LOADING}
    </pre>
  );
}

export function FilePreview({
  entry,
  onDownload,
}: Pick<FileViewerProps, "entry" | "onDownload">): ReactElement {
  const [failed, setFailed] = useState(false);
  const source = fileContentUrl(entry.path);
  const fail = (): void => {
    setFailed(true);
  };
  if (failed) {
    return <Summary entry={entry} note={NO_PREVIEW} onDownload={onDownload} />;
  }
  switch (entry.kind) {
    case "image":
      return (
        <img
          className={styles["imagePreview"]}
          src={source}
          alt={entry.name}
          onError={fail}
        />
      );
    case "pdf":
      return (
        <iframe
          className={styles["documentPreview"]}
          src={source}
          title={entry.name}
        />
      );
    case "video":
      return (
        <video
          className={styles["videoPreview"]}
          src={source}
          controls
          onError={fail}
        />
      );
    case "audio":
      return (
        <div className={styles["summary"]}>
          <span className={styles["summaryGlyph"]}>
            <Icon glyph={kindGlyphs.audio} />
          </span>
          <p className={styles["summaryName"]}>{entry.name}</p>
          <audio
            className={styles["audioPreview"]}
            src={source}
            controls
            onError={fail}
          />
        </div>
      );
    case "text":
      return (
        <TextPreview entry={entry} note={NO_PREVIEW} onDownload={onDownload} />
      );
    default:
      return (
        <Summary entry={entry} note={NO_PREVIEW} onDownload={onDownload} />
      );
  }
}

export function FileViewer({
  entry,
  onDownload,
  onPrevious,
  onNext,
  onClose,
}: FileViewerProps): ReactElement {
  return (
    <FullScreenViewer
      label={`Preview of ${entry.name}`}
      title={entry.name}
      detail={`${kindLabels[entry.kind]} · ${detailText(entry)}`}
      previousLabel="Previous image"
      nextLabel="Next image"
      closeLabel="Close preview"
      actions={
        <Button
          icon={<Icon glyph={DownloadMinimalisticIcon} />}
          onClick={() => {
            onDownload(entry);
          }}
        >
          Download
        </Button>
      }
      {...(onPrevious === undefined ? {} : { onPrevious })}
      {...(onNext === undefined ? {} : { onNext })}
      onClose={onClose}
    >
      <FilePreview key={entry.path} entry={entry} onDownload={onDownload} />
    </FullScreenViewer>
  );
}
