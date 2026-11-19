export const ENTRY_NAME_MAX_LENGTH = 255;
export const TRASH_FOLDER_NAME = ".lifeos-trash";

export const EMPTY_NAME_MESSAGE = "must not be empty";
export const DOT_NAME_MESSAGE = "must not be . or ..";
export const LONG_NAME_MESSAGE = `must be at most ${String(ENTRY_NAME_MAX_LENGTH)} characters`;
export const CONTROL_CHARACTER_MESSAGE = "must not contain control characters";
export const FORBIDDEN_CHARACTER_MESSAGE =
  'must not contain any of < > : " | ? * \\ /';
export const TRAILING_CHARACTER_MESSAGE = "must not end with a dot or a space";
export const RESERVED_NAME_MESSAGE = "is a name reserved by Windows";
export const TRASH_NAME_MESSAGE = "is the name of the trash folder";

const FORBIDDEN_CHARACTERS = /[<>:"|?*\\/]/;
const LAST_CONTROL_CODE = 0x1f;
const DELETE_CODE = 0x7f;
const RESERVED_DEVICE_NAME =
  /^(con|prn|aux|nul|conin\$|conout\$|com[0-9¹²³]|lpt[0-9¹²³])$/i;
const TRAILING_SPACES = / +$/;

function hasControlCharacter(name: string): boolean {
  for (let index = 0; index < name.length; index++) {
    const code = name.charCodeAt(index);
    if (code <= LAST_CONTROL_CODE || code === DELETE_CODE) {
      return true;
    }
  }
  return false;
}

function deviceNameOf(name: string): string {
  const firstDot = name.indexOf(".");
  const stem = firstDot === -1 ? name : name.slice(0, firstDot);
  return stem.replace(TRAILING_SPACES, "");
}

export function isReservedDeviceName(name: string): boolean {
  return RESERVED_DEVICE_NAME.test(deviceNameOf(name));
}

export function isTrashFolderName(name: string): boolean {
  return name.toLowerCase() === TRASH_FOLDER_NAME;
}

export function entryNameFault(name: string): string | null {
  if (name === "") {
    return EMPTY_NAME_MESSAGE;
  }
  if (name === "." || name === "..") {
    return DOT_NAME_MESSAGE;
  }
  if (name.length > ENTRY_NAME_MAX_LENGTH) {
    return LONG_NAME_MESSAGE;
  }
  if (hasControlCharacter(name)) {
    return CONTROL_CHARACTER_MESSAGE;
  }
  if (FORBIDDEN_CHARACTERS.test(name)) {
    return FORBIDDEN_CHARACTER_MESSAGE;
  }
  if (name.endsWith(".") || name.endsWith(" ")) {
    return TRAILING_CHARACTER_MESSAGE;
  }
  return isReservedDeviceName(name) ? RESERVED_NAME_MESSAGE : null;
}
