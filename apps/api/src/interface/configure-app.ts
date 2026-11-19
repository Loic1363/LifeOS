import { COVER_UPLOAD_MEDIA_TYPES } from "@lifeos/contracts";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { API_PREFIX } from "./api-prefix.js";
import {
  ApiExceptionFilter,
  notFoundAnswer,
} from "./validation/api-exception.filter.js";

export { API_PREFIX } from "./api-prefix.js";

interface IncomingRequest {
  readonly path: string;
}

interface JsonResponse {
  status(code: number): JsonResponse;
  json(body: unknown): unknown;
}

const API_ROOT = `/${API_PREFIX}`;

function isOutsideTheApi(path: string): boolean {
  return path !== API_ROOT && !path.startsWith(`${API_ROOT}/`);
}

function refuseRequestsOutsideTheApi(
  request: IncomingRequest,
  response: JsonResponse,
  next: () => void,
): void {
  if (isOutsideTheApi(request.path)) {
    const answer = notFoundAnswer();
    response.status(answer.status).json(answer.body);
    return;
  }
  next();
}

export const UPLOAD_BODY_MAX_BYTES = 8_000_000;
export const NO_REQUEST_TIMEOUT = 0;

interface TimedServer {
  requestTimeout: number;
}

function letLongUploadsFinish(app: NestExpressApplication): void {
  const server: TimedServer = app.getHttpServer();
  server.requestTimeout = NO_REQUEST_TIMEOUT;
}

export function configureApp(app: NestExpressApplication): void {
  app.setGlobalPrefix(API_PREFIX);
  app.useBodyParser("raw", {
    type: [...COVER_UPLOAD_MEDIA_TYPES],
    limit: UPLOAD_BODY_MAX_BYTES,
  });
  app.use(refuseRequestsOutsideTheApi);
  app.useGlobalFilters(new ApiExceptionFilter());
  app.enableShutdownHooks();
  letLongUploadsFinish(app);
}
