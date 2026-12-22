import type { PolicyDocument } from "wasp/entities";
import { HttpError, prisma } from "wasp/server";
import type {
  CreatePolicy,
  DeactivatePolicy,
  ListPolicies,
  SearchPolicies,
  UpdatePolicy,
} from "wasp/server/operations";
import { z } from "zod";
import { recordAuditEvent } from "../audit/audit";
import { requireAuthenticatedUser, requireRole } from "../auth/guards";
import {
  createPgPolicyRetriever,
  type PolicySearchHit,
  type RawSqlExecutor,
} from "./retriever";

// Knowledge operations (#18). Search: any authenticated user (used by the AI
// agent server-side in #20). Mutations: ADMIN only, audited; deactivation
// excludes documents from customer search immediately.

export type SearchPoliciesArgs = {
  query: string;
  category?: string;
  limit?: number;
};
export type CreatePolicyArgs = {
  title: string;
  category: string;
  content: string;
  version?: number;
};
export type UpdatePolicyArgs = { id: string } & Partial<CreatePolicyArgs>;

const policyInputSchema = z.object({
  title: z.string().trim().min(1).max(200),
  category: z.string().trim().min(1).max(80),
  content: z.string().trim().min(1).max(20000),
  version: z.number().int().min(1).optional(),
});

const executor: RawSqlExecutor = {
  $queryRaw: ((strings: TemplateStringsArray, ...values: unknown[]) =>
    (prisma.$queryRaw as (
      s: TemplateStringsArray,
      ...v: unknown[]
    ) => Promise<unknown>)(strings, ...values)) as RawSqlExecutor["$queryRaw"],
};
const policyRetriever = createPgPolicyRetriever(executor);

export const searchPolicies: SearchPolicies<
  SearchPoliciesArgs,
  PolicySearchHit[]
> = async (args, context) => {
  requireAuthenticatedUser(context);
  return policyRetriever.search(args.query, {
    limit: args.limit,
    category: args.category,
  });
};

export const listPolicies: ListPolicies<void, PolicyDocument[]> = async (
  _args,
  context,
) => {
  requireAuthenticatedUser(context);
  return context.entities.PolicyDocument.findMany({
    orderBy: [{ category: "asc" }, { title: "asc" }],
  });
};

export const createPolicy: CreatePolicy<CreatePolicyArgs, PolicyDocument> = async (
  args,
  context,
) => {
  const actor = requireRole(context, ["ADMIN"]);
  const parsed = policyInputSchema.safeParse(args);
  if (!parsed.success) throw new HttpError(400, parsed.error.issues[0]?.message);
  const doc = await context.entities.PolicyDocument.create({
    data: {
      title: parsed.data.title,
      category: parsed.data.category,
      content: parsed.data.content,
      version: parsed.data.version ?? 1,
      isActive: true,
    },
  });
  await recordAuditEvent(context.entities, {
    actorId: actor.id,
    actorRole: actor.role,
    action: "policy.create",
    entityType: "PolicyDocument",
    entityId: doc.id,
    after: { title: doc.title, category: doc.category, version: doc.version },
  });
  return doc;
};

export const updatePolicy: UpdatePolicy<UpdatePolicyArgs, PolicyDocument> = async (
  args,
  context,
) => {
  const actor = requireRole(context, ["ADMIN"]);
  const { id, ...patch } = args;
  const parsed = policyInputSchema.partial().safeParse(patch);
  if (!parsed.success) throw new HttpError(400, parsed.error.issues[0]?.message);
  const before = await context.entities.PolicyDocument.findUnique({
    where: { id },
  });
  if (!before) throw new HttpError(404);
  const doc = await context.entities.PolicyDocument.update({
    where: { id },
    data: parsed.data,
  });
  await recordAuditEvent(context.entities, {
    actorId: actor.id,
    actorRole: actor.role,
    action: "policy.update",
    entityType: "PolicyDocument",
    entityId: doc.id,
    before: { title: before.title, version: before.version },
    after: { title: doc.title, version: doc.version },
  });
  return doc;
};

export const deactivatePolicy: DeactivatePolicy<
  { id: string },
  PolicyDocument
> = async ({ id }, context) => {
  const actor = requireRole(context, ["ADMIN"]);
  const before = await context.entities.PolicyDocument.findUnique({
    where: { id },
  });
  if (!before) throw new HttpError(404);
  const doc = await context.entities.PolicyDocument.update({
    where: { id },
    data: { isActive: false },
  });
  await recordAuditEvent(context.entities, {
    actorId: actor.id,
    actorRole: actor.role,
    action: "policy.deactivate",
    entityType: "PolicyDocument",
    entityId: doc.id,
    before: { isActive: before.isActive },
    after: { isActive: false },
  });
  return doc;
};
