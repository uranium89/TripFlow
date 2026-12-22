// Pure RBAC decision logic (#13) — no Wasp/Prisma imports, unit-testable.
// `guards.ts` wraps these decisions into HttpError(401/403) for operations.

// Mirrors the Prisma `UserRole` enum (wasp/entities exports models only).
export type UserRole = "ADMIN" | "SALES_MANAGER" | "SALES_AGENT";

export type RoleUser = {
  id: string;
  username?: string;
  role: UserRole;
  isActive: boolean;
};

export type AccessDecision =
  | { allowed: true; user: RoleUser }
  | { allowed: false; status: 401 | 403 };

/**
 * Decide access for a possibly-anonymous user.
 * - no user            -> 401 (unauthenticated)
 * - deactivated user   -> 403 (fail closed)
 * - role not in list   -> 403 (when `allowedRoles` is provided)
 */
export function evaluateAccess(
  user: RoleUser | null | undefined,
  allowedRoles?: readonly UserRole[],
): AccessDecision {
  if (!user) return { allowed: false, status: 401 };
  if (!user.isActive) return { allowed: false, status: 403 };
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return { allowed: false, status: 403 };
  }
  return { allowed: true, user };
}

export const isAdmin = (user: RoleUser): boolean => user.role === "ADMIN";
export const isSalesManagerOrAdmin = (user: RoleUser): boolean =>
  user.role === "ADMIN" || user.role === "SALES_MANAGER";
