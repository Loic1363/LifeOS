export class OutsideRequest extends Error {
  constructor() {
    super("The map only asks LifeOS for its data");
    this.name = "OutsideRequest";
  }
}

export function ownRequest(
  address: string,
  origin: string,
): { readonly url: string } {
  const { protocol, origin: asked } = new URL(address, origin);
  if (asked !== origin && protocol !== "blob:" && protocol !== "data:") {
    throw new OutsideRequest();
  }
  return { url: address };
}
