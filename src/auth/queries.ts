import type { GetMe } from "wasp/server/operations";
import { requireAuthenticatedUser } from "./guards";

// Returns the authenticated user's operational profile (401 when anonymous,
// via the shared guard). Later dashboards use this for role-aware UI.
export const getMe: GetMe<void, { id: string; username: string; role: string; isActive: boolean }> =
  async (_args, context) => {
    const user = requireAuthenticatedUser(context);
    return {
      id: user.id,
      username: user.username ?? "",
      role: user.role,
      isActive: user.isActive,
    };
  };
