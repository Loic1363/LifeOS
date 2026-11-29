function scrollMarginTopOf(element: HTMLElement): number {
  const margin = Number.parseFloat(getComputedStyle(element).scrollMarginTop);
  return Number.isNaN(margin) ? 0 : margin;
}

export function bringSectionToTop(section: HTMLElement | null): void {
  if (section === null) {
    return;
  }
  if (section.getBoundingClientRect().top < scrollMarginTopOf(section)) {
    section.scrollIntoView({ block: "start" });
  }
}
