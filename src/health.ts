import type { HealthCheck } from "wasp/server/api";

// Liveness probe for Fly.io http_service checks (#14). Intentionally
// unauthenticated and dependency-free (no DB) so it only reports process liveness.
export const healthCheck: HealthCheck<never, { status: string }> = (
  _req,
  res,
) => {
  res.status(200).json({ status: "ok" });
};
