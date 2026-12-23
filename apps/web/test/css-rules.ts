export interface CssRule {
  readonly media: readonly string[];
  readonly selector: string;
  readonly body: string;
}

export function rulesOf(css: string, media: readonly string[] = []): CssRule[] {
  const rules: CssRule[] = [];
  let index = 0;
  for (
    let open = css.indexOf("{", index);
    open !== -1;
    open = css.indexOf("{", index)
  ) {
    const prelude = css.slice(index, open).trim().replace(/\s+/g, " ");
    let depth = 1;
    let close = open + 1;
    for (; depth > 0; close += 1) {
      if (css[close] === "{") {
        depth += 1;
      } else if (css[close] === "}") {
        depth -= 1;
      }
    }
    const inner = css.slice(open + 1, close - 1);
    if (prelude.startsWith("@media")) {
      rules.push(...rulesOf(inner, [...media, prelude]));
    } else {
      rules.push({ media, selector: prelude, body: inner });
    }
    index = close;
  }
  return rules;
}
