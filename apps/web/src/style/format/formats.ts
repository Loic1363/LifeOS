import type { Language } from "../../language";
import { dateTimeFormats } from "./date-time";
import { fileFormats } from "./files";
import { formatContextOf } from "./format-context";
import { gymFormats } from "./gym";
import { learningFormats } from "./learning";
import { formatCapitalized, milestoneFormats } from "./milestones";
import { outingFormats } from "./outings";
import { planFormats } from "./plans";
import { quantityFormats } from "./quantities";
import { statisticFormats } from "./statistics";
import { stretchFormats } from "./stretch";
import { updateFormats } from "./updates";
import { formatVideoLength, videoFormats } from "./videos";

function createFormats(language: Language) {
  const context = formatContextOf(language);
  return {
    ...dateTimeFormats(context),
    ...quantityFormats(context),
    ...stretchFormats(context),
    ...milestoneFormats(context),
    ...learningFormats(context),
    ...videoFormats(context),
    ...gymFormats(context),
    ...fileFormats(context),
    ...updateFormats(context),
    ...outingFormats(context),
    ...planFormats(context),
    ...statisticFormats(context),
    formatCapitalized,
    formatVideoLength,
    formatListed: context.words.listed,
    formatCount: context.tools.count,
    formatFigure: context.tools.figure,
    formatOneDecimal: (value: number) => context.tools.fixed(value, 1),
    formatFieldNumber: (value: number) =>
      String(value).replace(".", context.tools.decimalSign),
    formatAmount: (amount: number, unit: string) =>
      `${context.tools.figure(amount)}${context.tools.unitSpace}${unit}`,
    formatShare: (percent: number) =>
      context.words.quantity.share(context.tools.figure(percent)),
    formatSessionCount: (sessions: number) =>
      context.tools.count(sessions, context.words.nouns.session),
    formatToGo: context.words.quantity.toGo,
    formatWeeks: (weeks: number) =>
      context.tools.count(weeks, context.words.nouns.week),
    formatMonths: (months: number) =>
      context.tools.count(months, context.words.nouns.month),
  };
}

export type Formats = ReturnType<typeof createFormats>;

const FORMATS: Readonly<Record<Language, Formats>> = {
  en: createFormats("en"),
  fr: createFormats("fr"),
};

export function formatsOf(language: Language): Formats {
  return FORMATS[language];
}
