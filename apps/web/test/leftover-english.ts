const ENGLISH_WORDS =
  /(?<![\p{L}\d_./-])(?:evolution score|the|and|or|of|to|in|at|by|for|from|with|without|your|you|it|is|are|was|were|not|no|yet|day|days|week|weeks|month|today|yesterday|tomorrow|next|last|first|add|edit|log|logged|show|hide|open|close|save|cancel|done|set|sets|drink|drinks|water|coffee|sleep|steps|weight|mood|energy|streak|running|reading|words?|episodes?|outings?|goals?|target|settings|today’s|than|more|less|fewer|highest|lowest|best|worst|better|worse|clear|chart|charts|series|days’|back|again|never|every|each|all|any)(?![\p{L}\d_/-])/iu;

const SPOKEN_ATTRIBUTES = [
  "aria-label",
  "aria-valuetext",
  "aria-roledescription",
  "title",
  "placeholder",
  "alt",
];

function isInEnglishOnPurpose(element: Element): boolean {
  return element.closest('[lang="en"], script, style') !== null;
}

export function shownTextsIn(root: Element): readonly string[] {
  const texts: string[] = [];
  for (const element of [root, ...root.querySelectorAll("*")]) {
    if (isInEnglishOnPurpose(element)) {
      continue;
    }
    for (const node of element.childNodes) {
      if (node.nodeType === Node.TEXT_NODE) {
        texts.push(node.textContent ?? "");
      }
    }
    for (const name of SPOKEN_ATTRIBUTES) {
      texts.push(element.getAttribute(name) ?? "");
    }
  }
  return texts
    .map((text) => text.replace(/\s+/g, " ").trim())
    .filter((text) => text !== "");
}

export function leftoverEnglishIn(
  root: Element,
  typedByTheUser: readonly string[] = [],
): readonly string[] {
  const withoutUserTexts = (text: string): string =>
    typedByTheUser.reduce<string>(
      (rest, typed) => rest.replaceAll(typed, ""),
      text,
    );
  return [...new Set(shownTextsIn(root))].filter((text) =>
    ENGLISH_WORDS.test(withoutUserTexts(text)),
  );
}
