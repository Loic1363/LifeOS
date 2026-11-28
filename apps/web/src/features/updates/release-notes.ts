export type NotesInline =
  | { readonly kind: "text"; readonly text: string }
  | { readonly kind: "strong"; readonly text: string }
  | { readonly kind: "code"; readonly text: string }
  | {
      readonly kind: "link";
      readonly text: string;
      readonly href: string | null;
    };

export type NotesBlock =
  | {
      readonly kind: "heading";
      readonly inline: readonly NotesInline[];
    }
  | { readonly kind: "paragraph"; readonly inline: readonly NotesInline[] }
  | {
      readonly kind: "list";
      readonly items: readonly (readonly NotesInline[])[];
    };

export const ALLOWED_LINK_HOST = "github.com";

const INLINE_PATTERN = /\*\*([^*]+)\*\*|`([^`]+)`|\[([^\]]+)\]\(([^)\s]+)\)/g;
const HEADING_PATTERN = /^#{1,6}\s+(.*)$/;
const LIST_PATTERN = /^\s*[-*]\s+(.*)$/;

export function safeLink(href: string, baseUrl: string): string | null {
  try {
    const url = new URL(href, baseUrl);
    return url.protocol === "https:" && url.hostname === ALLOWED_LINK_HOST
      ? url.href
      : null;
  } catch {
    return null;
  }
}

export function parseInline(text: string, baseUrl: string): NotesInline[] {
  const parts: NotesInline[] = [];
  let index = 0;
  for (const match of text.matchAll(INLINE_PATTERN)) {
    if (match.index > index) {
      parts.push({ kind: "text", text: text.slice(index, match.index) });
    }
    const [whole, strong, code, label, href] = match;
    if (strong !== undefined) {
      parts.push({ kind: "strong", text: strong });
    } else if (code !== undefined) {
      parts.push({ kind: "code", text: code });
    } else if (label !== undefined && href !== undefined) {
      parts.push({ kind: "link", text: label, href: safeLink(href, baseUrl) });
    }
    index = match.index + whole.length;
  }
  if (index < text.length) {
    parts.push({ kind: "text", text: text.slice(index) });
  }
  return parts;
}

export function parseReleaseNotes(
  markdown: string,
  baseUrl: string,
): NotesBlock[] {
  const blocks: NotesBlock[] = [];
  let paragraph: string[] = [];
  let list: NotesInline[][] = [];
  const endParagraph = (): void => {
    if (paragraph.length > 0) {
      blocks.push({
        kind: "paragraph",
        inline: parseInline(paragraph.join(" "), baseUrl),
      });
      paragraph = [];
    }
  };
  const endList = (): void => {
    if (list.length > 0) {
      blocks.push({ kind: "list", items: list });
      list = [];
    }
  };
  for (const rawLine of markdown.replaceAll("\r", "").split("\n")) {
    const line = rawLine.trimEnd();
    const heading = HEADING_PATTERN.exec(line);
    const item = LIST_PATTERN.exec(line);
    if (line.trim() === "") {
      endParagraph();
      endList();
    } else if (heading !== null) {
      endParagraph();
      endList();
      blocks.push({
        kind: "heading",
        inline: parseInline(heading[1] ?? "", baseUrl),
      });
    } else if (item !== null) {
      endParagraph();
      list.push(parseInline(item[1] ?? "", baseUrl));
    } else {
      endList();
      paragraph.push(line.trim());
    }
  }
  endParagraph();
  endList();
  return blocks;
}

export function notesSummary(blocks: readonly NotesBlock[]): string {
  const items = blocks.reduce(
    (count, block) => count + (block.kind === "list" ? block.items.length : 0),
    0,
  );
  return items === 1 ? "1 change" : `${String(items)} changes`;
}

export const NOTES_FOLD_LIMIT = 5;

export function noteItemCount(blocks: readonly NotesBlock[]): number {
  return blocks.reduce(
    (count, block) => count + (block.kind === "list" ? block.items.length : 0),
    0,
  );
}

export function isFoldable(
  blocks: readonly NotesBlock[],
  limit: number = NOTES_FOLD_LIMIT,
): boolean {
  return noteItemCount(blocks) > limit;
}

export function foldedNotes(
  blocks: readonly NotesBlock[],
  limit: number = NOTES_FOLD_LIMIT,
): NotesBlock[] {
  const folded: NotesBlock[] = [];
  let shown = 0;
  for (const block of blocks) {
    if (shown >= limit) {
      break;
    }
    if (block.kind !== "list") {
      folded.push(block);
      continue;
    }
    const items = block.items.slice(0, limit - shown);
    shown += items.length;
    folded.push({ kind: "list", items });
  }
  return folded;
}

export function showAllLabel(blocks: readonly NotesBlock[]): string {
  return `Show all ${String(noteItemCount(blocks))}`;
}

export const SHOW_LESS_LABEL = "Show less";
