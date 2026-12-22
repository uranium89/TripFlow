import { HttpError } from "wasp/server";
import { evaluateAccess, type RoleUser, type UserRole } from "./access";

// Server-side RBAC guards (#13). Every Wasp query/action/job/api that touches
// protected data MUST call these first — never rely on UI-only hiding.
//   - unauthenticated           -> HttpError(401)
//   - authenticated, wrong role -> HttpError(403)
//   - deactivated account       -> HttpError(403)

export type { RoleUser, UserRole };

export type GuardContext = { user?: RoleUser | null | undefined };

export function requireAuthenticatedUser(context: GuardContext): RoleUser {
  const decision = evaluateAccess(context.user);
  if (!decision.allowed) throw new HttpError(decision.status);
  return decision.user;
}

export function requireRole(
  context: GuardContext,
  allowedRoles: readonly UserRole[],
): RoleUser {
  const decision = evaluateAccess(context.user, allowedRoles);
  if (!decision.allowed) throw new HttpError(decision.status);
  return decision.user;
}
