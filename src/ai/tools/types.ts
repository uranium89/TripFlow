import type { z } from "zod";
import type { ToolDefinition } from "../gateway";
import type { PolicyRetriever } from "../../knowledge/retriever";

// Agent tool contracts (#20). The registry is an ALLOWLIST: exactly these
// five read/hold/escalate tools exist. There is deliberately NO tool that
// modifies prices, grants discounts, or marks payments paid (AC-1) — the
// model physically cannot call what is not registered.

export type DepartureSummary = {
  departureId: string;
  tourCode: string;
  title: string;
  category: "DOMESTIC" | "OUTBOUND";
  departureDate: string;
  returnDate: string;
  adultPriceVnd: number;
  childPriceVnd: number;
  seatsAvailable: number;
};

/** Read-only catalog access for tools (Prisma impl in prismaCatalogRepo). */
export interface CatalogReadRepo {
  searchDepartures(filter: {
    category?: "DOMESTIC" | "OUTBOUND";
    query?: string;
    fromDate?: string;
    toDate?: string;
    limit: number;
  }): Promise<DepartureSummary[]>;
  getDeparture(departureId: string): Promise<DepartureSummary | null>;
}

/** Seat-hold engine contract — concrete atomic implementation lands in #24. */
export interface HoldService {
  createHold(input: {
    departureId: string;
    adults: number;
    children: number;
    lead: { name: string; phone: string; email?: string };
  }): Promise<{
    bookingCode: string;
    status: string;
    quotedTotalVnd: number;
    depositVnd: number;
    holdExpiresAt: string;
  }>;
}

/** HITL escalation contract — router lands in #23. */
export interface ApprovalRequester {
  request(input: {
    reason: "DISCOUNT" | "CANCEL" | "MODIFY" | "COMPLAINT" | "LOW_CONFIDENCE";
    summary: string;
  }): Promise<{ approvalId: string }>;
}

export type ToolContext = {
  catalog: CatalogReadRepo;
  policies: Pick<PolicyRetriever, "search">;
  holds: HoldService;
  approvals: ApprovalRequester;
};

export type AgentTool<Args> = {
  name: string;
  description: string;
  definition: ToolDefinition;
  schema: z.ZodType<Args>;
  execute(args: Args, ctx: ToolContext): Promise<unknown>;
};
