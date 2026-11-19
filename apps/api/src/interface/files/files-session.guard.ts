import type { IncomingMessage } from "node:http";
import {
  type CanActivate,
  type ExecutionContext,
  Inject,
  Injectable,
} from "@nestjs/common";
import { filesLocked } from "../../application/files/files-error.js";
import { FilesLock } from "../../application/files/files-lock.js";
import { tokenOf } from "./request-device.js";

@Injectable()
export class FilesSessionGuard implements CanActivate {
  constructor(@Inject(FilesLock) private readonly lock: FilesLock) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<IncomingMessage>();
    if (!(await this.lock.isUnlocked(tokenOf(request)))) {
      throw filesLocked();
    }
    return true;
  }
}
