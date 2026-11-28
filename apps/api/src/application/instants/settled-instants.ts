export type InstantsSettlement = "settled" | "unsettled" | "unreadable";

export interface InstantsSettlementProbe {
  settlement(): Promise<InstantsSettlement>;
}

export const UNSETTLED_INSTANTS_MESSAGE =
  "The instants of this database are not settled: the migrate service recorded no decision in instant_correction, and its log says why. The API does not start on such a database.";

export const UNREADABLE_INSTANTS_MESSAGE =
  "The database could not be reached, so the record of its instants was not read. The API starts and reports the database as down.";

export class UnsettledInstants extends Error {
  constructor() {
    super(UNSETTLED_INSTANTS_MESSAGE);
    this.name = "UnsettledInstants";
  }
}

export type AcceptedSettlement = Exclude<InstantsSettlement, "unsettled">;

export async function requireSettledInstants(
  probe: InstantsSettlementProbe,
): Promise<AcceptedSettlement> {
  const settlement = await probe.settlement();
  if (settlement === "unsettled") {
    throw new UnsettledInstants();
  }
  return settlement;
}
