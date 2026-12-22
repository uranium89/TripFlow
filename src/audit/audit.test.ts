import { describe, expect, it } from "vitest";
import { recordAuditEvent, type AuditEntities } from "./audit";

describe("recordAuditEvent (#13 AC-3)", () => {
  it("persists append-only row with actor fields and PII-masked payloads", async () => {
    const created: unknown[] = [];
    const entities: AuditEntities = {
      AuditLog: {
        create: async (args: { data: never }) => {
          created.push(args.data);
          return args.data;
        },
      },
    };
    await recordAuditEvent(entities, {
      actorId: "admin-1",
      actorRole: "ADMIN",
      action: "tour.update",
      entityType: "Tour",
      entityId: "tour-9",
      before: { priceVnd: 100, phone: "0901234567" },
      after: { priceVnd: 120, token: "abc-secret" },
      ipHash: "deadbeef",
    });
    expect(created).toHaveLength(1);
    const row = created[0] as {
      actorId: string;
      actorRole: string;
      action: string;
      entityType: string;
      entityId: string;
      beforeMasked: Record<string, unknown>;
      afterMasked: Record<string, unknown>;
    };
    expect(row.actorId).toBe("admin-1");
    expect(row.actorRole).toBe("ADMIN");
    expect(row.action).toBe("tour.update");
    expect(row.beforeMasked.priceVnd).toBe(100);
    expect(row.beforeMasked.phone).toBe("***");
    expect(row.afterMasked.token).toBe("***");
    expect(JSON.stringify(row)).not.toContain("0901234567");
    expect(JSON.stringify(row)).not.toContain("abc-secret");
  });
});
