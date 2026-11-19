import type { RandomIds } from "../src/application/files/files-lock-ports.js";

const ID_LENGTH = 12;
const HEXADECIMAL = 16;

export class SequenceIds implements RandomIds {
  private issued = 0;

  next(): string {
    this.issued += 1;
    return this.issued.toString(HEXADECIMAL).padStart(ID_LENGTH, "0");
  }
}
