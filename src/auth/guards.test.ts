import { describe, expect, it } from "vitest";
import { evaluateAccess, type RoleUser } from "./access";

const agent: RoleUser = { id: "u1", role: "SALES_AGENT", isActive: true };
const manager: RoleUser = { id: "u2", role: "SALES_MANAGER", isActive: true };
const admin: RoleUser = { id: "u3", role: "ADMIN", isActive: true };

describe("RBAC access decisions (#13)", () => {
  it("AC-1: unauthenticated -> 401", () => {
    expect(evaluateAccess(null)).toEqual({ allowed: false, status: 401 });
    expect(evaluateAccess(undefined, ["ADMIN"])).toEqual({
      allowed: false,
      status: 401,
    });
  });

  it("AC-2: SALES_AGENT on ADMIN/MANAGER-only operation -> 403", () => {
    expect(evaluateAccess(agent, ["ADMIN"])).toEqual({
      allowed: false,
      status: 403,
    });
    expect(evaluateAccess(agent, ["ADMIN", "SALES_MANAGER"])).toEqual({
      allowed: false,
      status: 403,
    });
    expect(evaluateAccess(manager, ["ADMIN"])).toEqual({
      allowed: false,
      status: 403,
    });
  });

  it("allowed roles pass; deactivated user -> 403", () => {
    expect(evaluateAccess(admin, ["ADMIN"])).toEqual({
      allowed: true,
      user: admin,
    });
    expect(evaluateAccess(manager, ["ADMIN", "SALES_MANAGER"]).allowed).toBe(true);
    expect(evaluateAccess(agent).allowed).toBe(true);
    expect(evaluateAccess({ ...agent, isActive: false })).toEqual({
      allowed: false,
      status: 403,
    });
  });
});
