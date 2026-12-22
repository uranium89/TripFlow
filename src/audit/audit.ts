import type { UserRole } from "../auth/access";
import { maskPII } from "../lib/pii";

// Append-only AuditLog writer (#13). This is the ONLY write path for audit
// rows: it always masks before/after payloads (no plaintext PII/tokens) and
// never updates or deletes. Callers pass the already-authorized actor.

export type AuditEventInput = {
  actorId?: string | null;
  actorRole?: UserRole | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  before?: unknown;
  after?: unknown;
  ipHash?: string | null;
};

type AuditLogCreateClient = {
  create: (args: {
    data: {
      actorId: string | null;
      actorRole: UserRole | null;
      action: string;
      entityType: string;
      entityId: string | null;
      beforeMasked: unknown;
      afterMasked: unknown;
      ipHash: string | null;
    };
  }) => Promise<unknown>;
};

export type AuditEntities = { AuditLog: AuditLogCreateClient };

export async function recordAuditEvent(
  entities: AuditEntities,
  event: AuditEventInput,
): Promise<void> {
  await entities.AuditLog.create({
    data: {
      actorId: event.actorId ?? null,
      actorRole: event.actorRole ?? null,
      action: event.action,
      entityType: event.entityType,
      entityId: event.entityId ?? null,
      beforeMasked: event.before === undefined ? null : maskPII(event.before),
      afterMasked: event.after === undefined ? null : maskPII(event.after),
      ipHash: event.ipHash ?? null,
    },
  });
}
