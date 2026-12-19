const REGULAR_EXPRESSION_SIGNS = /[.*+?^${}()|[\]\\]/g;

export function frenchName(text: string): RegExp {
  const literal = text.replace(REGULAR_EXPRESSION_SIGNS, "\\$&");
  return new RegExp(`^${literal.replace(/ /g, "\\s")}$`, "u");
}
