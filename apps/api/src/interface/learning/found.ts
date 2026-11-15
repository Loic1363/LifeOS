import { NotFoundException } from "@nestjs/common";

export function found<Item>(item: Item | null): Item {
  if (item === null) {
    throw new NotFoundException();
  }
  return item;
}

export function removed(done: boolean): void {
  if (!done) {
    throw new NotFoundException();
  }
}
