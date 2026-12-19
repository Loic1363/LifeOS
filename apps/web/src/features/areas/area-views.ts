export interface AreaViews {
  readonly current: string | null;
  readonly hrefOf: (view: string | null) => string;
  readonly open: (view: string | null) => void;
}

export const FIRST_VIEW: AreaViews = {
  current: null,
  hrefOf: () => "",
  open: () => undefined,
};
