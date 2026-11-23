export type DatabaseStatus = "up" | "down";

export interface HealthResponse {
  readonly status: "ok";
  readonly version: string;
  readonly database: DatabaseStatus;
}
