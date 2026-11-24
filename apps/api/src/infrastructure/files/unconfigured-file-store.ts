import type { FileStore } from "../../application/files/file-store.js";
import { filesNotSetUp } from "../../application/files/files-error.js";

function refuse(): Promise<never> {
  return Promise.reject(filesNotSetUp());
}

export class UnconfiguredFileStore implements FileStore {
  entry = refuse;
  list = refuse;
  names = refuse;
  space = refuse;
  createFolder = refuse;
  ensureFolder = refuse;
  rename = refuse;
  copy = refuse;
  readWhole = refuse;
  write = refuse;
  receive = refuse;
  discard = refuse;
  placeUpload = refuse;
  nameCase = refuse;

  read(): AsyncIterable<Uint8Array> {
    return { [Symbol.asyncIterator]: () => ({ next: refuse }) };
  }
}
