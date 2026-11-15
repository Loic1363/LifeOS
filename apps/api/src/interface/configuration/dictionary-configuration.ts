export interface DictionaryConfiguration {
  readonly deeplApiKey: string | null;
  readonly myMemoryContact: string | null;
}

export const DICTIONARY_CONFIGURATION = Symbol("DictionaryConfiguration");

export const DEEPL_API_KEY_VARIABLE = "DEEPL_API_KEY";
export const MYMEMORY_CONTACT_VARIABLE = "MYMEMORY_CONTACT";
export const DEEPL_API_KEY_MAX_LENGTH = 120;
export const MYMEMORY_CONTACT_MAX_LENGTH = 120;

const PRINTABLE_WITHOUT_SPACES = /^[\x21-\x7E]+$/;
const EMAIL_ADDRESS = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Environment = Readonly<Record<string, string | undefined>>;

function optionalValue(
  environment: Environment,
  variable: string,
): string | null {
  const value = environment[variable]?.trim() ?? "";
  return value === "" ? null : value;
}

export function loadDictionaryConfiguration(
  environment: Environment,
): DictionaryConfiguration {
  const deeplApiKey = optionalValue(environment, DEEPL_API_KEY_VARIABLE);
  if (
    deeplApiKey !== null &&
    (deeplApiKey.length > DEEPL_API_KEY_MAX_LENGTH ||
      !PRINTABLE_WITHOUT_SPACES.test(deeplApiKey))
  ) {
    throw new Error(
      `${DEEPL_API_KEY_VARIABLE} must be at most ${String(DEEPL_API_KEY_MAX_LENGTH)} plain characters, without spaces`,
    );
  }
  const myMemoryContact = optionalValue(environment, MYMEMORY_CONTACT_VARIABLE);
  if (
    myMemoryContact !== null &&
    (myMemoryContact.length > MYMEMORY_CONTACT_MAX_LENGTH ||
      !PRINTABLE_WITHOUT_SPACES.test(myMemoryContact) ||
      !EMAIL_ADDRESS.test(myMemoryContact))
  ) {
    throw new Error(
      `${MYMEMORY_CONTACT_VARIABLE} must be an email address of at most ${String(MYMEMORY_CONTACT_MAX_LENGTH)} characters`,
    );
  }
  return { deeplApiKey, myMemoryContact };
}
