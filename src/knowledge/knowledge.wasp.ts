import { type Spec, action, page, query, route } from "@wasp.sh/spec";
import { KnowledgePage } from "./KnowledgePage" with { type: "ref" };
import {
  createPolicy,
  deactivatePolicy,
  listPolicies,
  searchPolicies,
  updatePolicy,
} from "./operations" with { type: "ref" };

export const knowledgeSpec: Spec = [
  route("KnowledgeRoute", "/admin/knowledge", page(KnowledgePage, { authRequired: true })),
  query(searchPolicies, { entities: ["PolicyDocument"] }),
  query(listPolicies, { entities: ["PolicyDocument"] }),
  action(createPolicy, { entities: ["PolicyDocument", "AuditLog"] }),
  action(updatePolicy, { entities: ["PolicyDocument", "AuditLog"] }),
  action(deactivatePolicy, { entities: ["PolicyDocument", "AuditLog"] }),
];
