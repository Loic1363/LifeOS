export type DatabaseStatus = "up" | "down";

export interface HealthResponse {
  readonly status: "ok";
  readonly database: DatabaseStatus;
}
