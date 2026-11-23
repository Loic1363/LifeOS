import type { ReactElement } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router";
import {
  type FilesLocation,
  segmentsOf,
} from "../features/files/files-location";
import { FilesPage } from "../features/files/FilesPage";
import {
  FILES_FOLDER_SCOPE,
  FILES_PATH,
  FILES_PREVIEW_PARAMETER,
  FILES_SCOPE_PARAMETER,
  FILES_SEARCH_PARAMETER,
  FILES_TRASH_VIEW,
  FILES_VIEW_PARAMETER,
  SETTINGS_PATH,
} from "./paths";

export function filesLocationOf(
  folder: string | undefined,
  parameters: URLSearchParams,
): FilesLocation {
  const query = parameters.get(FILES_SEARCH_PARAMETER)?.trim() ?? "";
  return {
    path: (folder ?? "")
      .split("/")
      .filter((segment) => segment !== "")
      .join("/"),
    view:
      parameters.get(FILES_VIEW_PARAMETER) === FILES_TRASH_VIEW
        ? "trash"
        : "folder",
    query,
    scope:
      query !== "" &&
      parameters.get(FILES_SCOPE_PARAMETER) === FILES_FOLDER_SCOPE
        ? "folder"
        : "drive",
    preview: parameters.get(FILES_PREVIEW_PARAMETER),
  };
}

export function filesHref(location: FilesLocation): string {
  if (location.view === "trash") {
    return `${FILES_PATH}?${FILES_VIEW_PARAMETER}=${FILES_TRASH_VIEW}`;
  }
  const folder = segmentsOf(location.path).map(encodeURIComponent).join("/");
  const parameters = new URLSearchParams();
  if (location.query !== "") {
    parameters.set(FILES_SEARCH_PARAMETER, location.query);
    if (location.scope === "folder") {
      parameters.set(FILES_SCOPE_PARAMETER, FILES_FOLDER_SCOPE);
    }
  }
  if (location.preview !== null) {
    parameters.set(FILES_PREVIEW_PARAMETER, location.preview);
  }
  const query = parameters.toString();
  return `${FILES_PATH}${folder === "" ? "" : `/${folder}`}${query === "" ? "" : `?${query}`}`;
}

export function FilesRoute(): ReactElement {
  const navigate = useNavigate();
  const { "*": folder } = useParams();
  const [parameters] = useSearchParams();
  return (
    <FilesPage
      location={filesLocationOf(folder, parameters)}
      hrefOf={filesHref}
      onNavigate={(location, options) => {
        void navigate(filesHref(location), {
          replace: options?.replace ?? false,
        });
      }}
      onOpenSettings={() => {
        void navigate(SETTINGS_PATH);
      }}
    />
  );
}
