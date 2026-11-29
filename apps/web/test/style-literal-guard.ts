const NAMED_COLORS = new Set(
  `aliceblue antiquewhite aqua aquamarine azure beige bisque black
  blanchedalmond blue blueviolet brown burlywood cadetblue chartreuse chocolate
  coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod
  darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange
  darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray
  darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey
  dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold
  goldenrod gray green greenyellow grey honeydew hotpink indianred indigo ivory
  khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral
  lightcyan lightgoldenrodyellow lightgray lightgreen lightgrey lightpink
  lightsalmon lightseagreen lightskyblue lightslategray lightslategrey
  lightsteelblue lightyellow lime limegreen linen magenta maroon
  mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen
  mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue
  mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange
  orangered orchid palegoldenrod palegreen paleturquoise palevioletred
  papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red
  rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna
  silver skyblue slateblue slategray slategrey snow springgreen steelblue tan
  teal thistle tomato turquoise violet wheat white whitesmoke yellow
  yellowgreen`.split(/\s+/),
);

const HEX_COLOR = /#[0-9a-f]{3,8}\b/i;
const COLOR_FUNCTION =
  /\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|color-mix)\(/i;
const ABSOLUTE_LENGTH = /\d(?:px|rem|em|pt|ch|ex)\b/i;
const FONT_FAMILY = /font-family/i;
const TOKEN_REFERENCE = /var\(--[a-z0-9-]+\)/gi;
const RULE_BODY = /\{([^{}]*)\}/g;
const WORD = /[a-z-]+/gi;
const TOKEN_ONLY_PROPERTIES = new Set(["font", "box-shadow", "text-shadow"]);
const TOKEN_FREE_KEYWORDS = new Set(["inherit", "none", ""]);

interface Declaration {
  readonly property: string;
  readonly value: string;
}

function declarationsOf(css: string): Declaration[] {
  return [...css.matchAll(RULE_BODY)].flatMap(([, body = ""]) =>
    body.split(";").flatMap((declaration) => {
      const separator = declaration.indexOf(":");
      return separator === -1
        ? []
        : [
            {
              property: declaration.slice(0, separator).trim().toLowerCase(),
              value: declaration.slice(separator + 1).trim(),
            },
          ];
    }),
  );
}

function declarationViolations({ property, value }: Declaration): string[] {
  const literalPart = value.replace(TOKEN_REFERENCE, "").trim();
  const violations: string[] = [];
  const namedColor = (literalPart.match(WORD) ?? []).find((word) =>
    NAMED_COLORS.has(word.toLowerCase()),
  );
  if (namedColor !== undefined && !property.startsWith("--")) {
    violations.push(`named color "${namedColor}" in ${property}`);
  }
  if (
    TOKEN_ONLY_PROPERTIES.has(property) &&
    !TOKEN_FREE_KEYWORDS.has(literalPart)
  ) {
    violations.push(`${property} must come from a token, found "${value}"`);
  }
  return violations;
}

export function findStyleLiterals(css: string): string[] {
  const violations: string[] = [];
  const hexColor = HEX_COLOR.exec(css);
  if (hexColor) {
    violations.push(`hex color "${hexColor[0]}"`);
  }
  const colorFunction = COLOR_FUNCTION.exec(css);
  if (colorFunction) {
    violations.push(`color function "${colorFunction[0]}"`);
  }
  const length = ABSOLUTE_LENGTH.exec(css);
  if (length) {
    violations.push(`length literal near "${length[0]}"`);
  }
  if (FONT_FAMILY.test(css)) {
    violations.push("font-family declaration");
  }
  return [...violations, ...declarationsOf(css).flatMap(declarationViolations)];
}

const SCRIPT_BODY = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi;
const QUOTED_HEX_COLOR =
  /["'`]#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})["'`]/i;
const QUOTED_WORD = /["'`]([a-z]+)["'`]/gi;

export function inlineScriptsOf(html: string): string[] {
  return [...html.matchAll(SCRIPT_BODY)].map(([, body = ""]) => body);
}

export function findColorLiterals(source: string): string[] {
  const violations: string[] = [];
  const hexColor = QUOTED_HEX_COLOR.exec(source);
  if (hexColor) {
    violations.push(`hex color ${hexColor[0]}`);
  }
  const colorFunction = COLOR_FUNCTION.exec(source);
  if (colorFunction) {
    violations.push(`color function "${colorFunction[0]}"`);
  }
  return violations;
}

export function findNamedColors(source: string): string[] {
  return [...source.matchAll(QUOTED_WORD)]
    .map(([, word = ""]) => word.toLowerCase())
    .filter((word) => NAMED_COLORS.has(word))
    .map((word) => `named color "${word}"`);
}

const TOKEN_USE = /var\((--[a-z0-9-]+)/gi;
const LOCAL_DEFINITION = /(--[a-z0-9-]+)\s*:/gi;

export function definedCustomProperties(css: string): string[] {
  return [
    ...new Set(
      [...css.matchAll(LOCAL_DEFINITION)].map(([, name = ""]) => name),
    ),
  ];
}

export function findUnknownTokens(
  css: string,
  knownTokens: ReadonlySet<string>,
): string[] {
  const locallyDefined = new Set(definedCustomProperties(css));
  return [...css.matchAll(TOKEN_USE)]
    .map(([, name = ""]) => name)
    .filter((name) => !knownTokens.has(name) && !locallyDefined.has(name));
}
