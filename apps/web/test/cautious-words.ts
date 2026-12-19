export const CAUSAL_OR_MEDICAL =
  /\b(caus\w*|because|due to|leads? to|makes?|improv\w*|harm\w*|should|must|avoid|try|doctor|health\w*|risk\w*|symptom\w*|treat\w*|disease|recommend\w*|advice)\b/i;

export const CAUSAL_OR_MEDICAL_IN_FRENCH =
  /(?<!\p{L})(caus\p{L}*|parce qu\p{L}*|grâce à|à l’origine|entraîn\p{L}*|provoqu\p{L}*|améliore\p{L}*|aggrav\p{L}*|nui(?:re|t à|sent|sible)\p{L}*|conduit à|rend(?:ent)?|il faudrait|devriez|devez|évit\p{L}*|essay\p{L}*|médecin\p{L}*|santé|risqu\p{L}*|symptôm\p{L}*|trait(?:er|ement)\p{L}*|maladi\p{L}*|recommand\p{L}*|conseil\p{L}*)(?!\p{L})/iu;
