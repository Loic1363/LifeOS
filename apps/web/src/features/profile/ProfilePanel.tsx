import { DISPLAY_NAME_MAX_LENGTH } from "@lifeos/contracts";
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type ReactElement,
} from "react";
import { useChangeProfilePhoto, useRemoveProfilePhoto } from "../../data";
import { Button, LinkButton, SidePanel, TextField, useWording } from "../../ui";
import { SaveStatusNote } from "../autosave/SaveStatusNote";
import { ImageFileError } from "../images/shrink-image";
import { ageText, isProfileText, type ProfileField } from "./profile-draft";
import styles from "./profile-panel.module.css";
import {
  PHOTO_FILE_TYPES,
  squarePhoto,
  type PhotoSquarer,
} from "./square-photo";
import type { ProfileEntry } from "./use-profile-entry";

export interface ProfilePanelProps {
  open: boolean;
  entry: ProfileEntry;
  squareImage?: PhotoSquarer;
  onClose: () => void;
}

const FIRST_FIELD = "input:not([type='file']):not(:disabled)";

interface PhotoProps {
  entry: ProfileEntry;
  squareImage: PhotoSquarer;
}

function Photo({ entry, squareImage }: PhotoProps): ReactElement {
  const words = useWording().messages.profile;
  const input = useRef<HTMLInputElement>(null);
  const changePhoto = useChangeProfilePhoto();
  const removePhoto = useRemoveProfilePhoto();
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const photoUrl = entry.profile?.photoUrl ?? null;
  const name = entry.profile?.displayName ?? "";

  const act = (action: () => Promise<void>, failed: string): void => {
    setProblem(null);
    setBusy(true);
    action()
      .catch((failure: unknown) => {
        console.warn(failed, failure);
        setProblem(
          failure instanceof ImageFileError
            ? words.imageProblems[failure.problem]
            : failed,
        );
      })
      .finally(() => {
        setBusy(false);
      });
  };

  const upload = (event: ChangeEvent<HTMLInputElement>): void => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file !== undefined) {
      act(
        async () => changePhoto(await squareImage(file)),
        words.photoNotChanged,
      );
    }
  };

  return (
    <section className={styles["photoRow"]} aria-label={words.photo}>
      {photoUrl === null ? (
        <span className={styles["placeholder"]} aria-hidden="true">
          {name.trim().charAt(0).toUpperCase()}
        </span>
      ) : (
        <img className={styles["photo"]} src={photoUrl} alt={words.yourPhoto} />
      )}
      <div className={styles["photoActions"]}>
        <span className={styles["fieldLabel"]}>{words.photo}</span>
        <span className={styles["links"]}>
          <LinkButton
            onClick={() => {
              if (!busy) {
                input.current?.click();
              }
            }}
          >
            {photoUrl === null ? words.uploadPhoto : words.changePhoto}
          </LinkButton>
          {photoUrl !== null && (
            <LinkButton
              onClick={() => {
                if (!busy) {
                  act(removePhoto, words.photoNotRemoved);
                }
              }}
            >
              {words.removePhoto}
            </LinkButton>
          )}
        </span>
        <span className={styles["note"]}>{words.photoNote}</span>
        {problem !== null && (
          <p className={styles["formError"]} role="alert">
            {problem}
          </p>
        )}
      </div>
      <input
        ref={input}
        className={styles["fileInput"]}
        type="file"
        accept={PHOTO_FILE_TYPES}
        aria-label={words.photoFile}
        tabIndex={-1}
        onChange={upload}
      />
    </section>
  );
}

function ProfileForm({ entry, squareImage }: PhotoProps): ReactElement {
  const wording = useWording();
  const words = wording.messages.profile;
  const form = useRef<HTMLDivElement>(null);
  const { draft, errors, edit, profile } = entry;
  const ready = draft !== undefined;

  useEffect(() => {
    if (ready) {
      form.current?.querySelector<HTMLElement>(FIRST_FIELD)?.focus();
    }
  }, [ready]);

  if (draft === undefined) {
    return <div ref={form} />;
  }

  const change =
    (field: ProfileField) =>
    (text: string): void => {
      if (isProfileText(field, text)) {
        edit(field, text);
      }
    };
  const age = ageText(profile?.age ?? null, wording);

  return (
    <div ref={form} className={styles["form"]}>
      {errors.profile !== undefined && (
        <p className={styles["formError"]} role="alert">
          {errors.profile}
        </p>
      )}
      <Photo entry={entry} squareImage={squareImage} />
      <TextField
        label={words.displayName}
        value={draft.displayName}
        scale="roomy"
        width="full"
        maxLength={DISPLAY_NAME_MAX_LENGTH}
        hint={words.displayNameHint}
        {...(errors.displayName === undefined
          ? {}
          : { error: errors.displayName })}
        onChange={change("displayName")}
      />
      <div className={styles["pair"]}>
        <TextField
          label={words.birthDate}
          value={draft.birthDate}
          type="date"
          scale="roomy"
          width="full"
          {...(errors.birthDate === undefined
            ? {}
            : { error: errors.birthDate })}
          onChange={change("birthDate")}
        />
        <TextField
          label={words.height}
          value={draft.heightCm}
          scale="roomy"
          width="full"
          inputMode="numeric"
          suffix="cm"
          hint={words.optional}
          {...(errors.heightCm === undefined ? {} : { error: errors.heightCm })}
          onChange={change("heightCm")}
        />
      </div>
      <dl className={styles["age"]}>
        <dt className={styles["fieldLabel"]}>{words.age}</dt>
        <dd
          className={styles["ageValue"]}
          data-missing={age === null}
          data-testid="profile-age"
        >
          {age ?? words.ageWithoutBirthDate}
        </dd>
      </dl>
    </div>
  );
}

export function ProfilePanel({
  open,
  entry,
  squareImage = squarePhoto,
  onClose,
}: ProfilePanelProps): ReactElement {
  const { common, profile: words } = useWording().messages;
  const done = (): void => {
    entry.flush();
    onClose();
  };

  return (
    <SidePanel
      open={open}
      label={words.title}
      closeLabel={words.closePanel}
      onClose={onClose}
      header={
        <>
          <h2 className={styles["title"]}>{words.title}</h2>
          <span className={styles["status"]}>
            <SaveStatusNote entry={entry} indicator="dot" />
          </span>
        </>
      }
      footer={
        <>
          <span className={styles["footnote"]}>
            {common.changesSaveAutomatically}
          </span>
          <Button variant="primary" onClick={done}>
            {common.done}
          </Button>
        </>
      }
    >
      <ProfileForm entry={entry} squareImage={squareImage} />
    </SidePanel>
  );
}
