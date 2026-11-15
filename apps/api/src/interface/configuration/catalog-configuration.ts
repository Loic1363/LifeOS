export interface CatalogConfiguration {
  readonly openLibraryContact: string | null;
}

export const CATALOG_CONFIGURATION = Symbol("CatalogConfiguration");

export const OPEN_LIBRARY_CONTACT_VARIABLE = "OPEN_LIBRARY_CONTACT";
export const OPEN_LIBRARY_CONTACT_MAX_LENGTH = 120;

const PRINTABLE_WITHOUT_PARENTHESES = /^[\x20-\x27\x2A-\x7E]+$/;

type Environment = Readonly<Record<string, string | undefined>>;

export function loadCatalogConfiguration(
  environment: Environment,
): CatalogConfiguration {
  const contact = environment[OPEN_LIBRARY_CONTACT_VARIABLE]?.trim() ?? "";
  if (contact === "") {
    return { openLibraryContact: null };
  }
  if (
    contact.length > OPEN_LIBRARY_CONTACT_MAX_LENGTH ||
    !PRINTABLE_WITHOUT_PARENTHESES.test(contact)
  ) {
    throw new Error(
      `${OPEN_LIBRARY_CONTACT_VARIABLE} must be at most ${String(OPEN_LIBRARY_CONTACT_MAX_LENGTH)} plain characters, without parentheses`,
    );
  }
  return { openLibraryContact: contact };
}
