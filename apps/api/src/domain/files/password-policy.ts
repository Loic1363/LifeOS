export const FILES_PASSWORD_MIN_LENGTH = 8;
export const FILES_PASSWORD_MAX_LENGTH = 200;

export const PASSWORD_LENGTH_MESSAGE = `must be between ${String(FILES_PASSWORD_MIN_LENGTH)} and ${String(FILES_PASSWORD_MAX_LENGTH)} characters`;

export function passwordFault(password: string): string | null {
  return password.length < FILES_PASSWORD_MIN_LENGTH ||
    password.length > FILES_PASSWORD_MAX_LENGTH
    ? PASSWORD_LENGTH_MESSAGE
    : null;
}
