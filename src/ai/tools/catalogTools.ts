import { z } from "zod";
import type { AgentTool } from "./types";

// The five allowlisted agent tools (#20). Prices/totals always come from DB
// snapshots via the read repo / hold service — the model never supplies
// numbers, and no tool accepts a discount or price override.

function definition(name: string, description: string, parameters: unknown) {
  return { type: "function" as const, function: { name, description, parameters } };
}

export const searchToursTool: AgentTool<{
  query?: string;
  category?: "DOMESTIC" | "OUTBOUND";
  fromDate?: string;
  toDate?: string;
  limit?: number;
}> = {
  name: "searchTours",
  description:
    "Tìm lịch khởi hành tour theo danh mục/khoảng ngày/cụm từ khóa. Trả về departureId, ngày, giá VNĐ và số ghế trống lấy từ cơ sở dữ liệu.",
  definition: definition(
    "searchTours",
    "Tìm lịch khởi hành tour theo danh mục/khoảng ngày/cụm từ khóa.",
    {
      type: "object",
      properties: {
        query: { type: "string" },
        category: { type: "string", enum: ["DOMESTIC", "OUTBOUND"] },
        fromDate: { type: "string", format: "date" },
        toDate: { type: "string", format: "date" },
        limit: { type: "integer", minimum: 1, maximum: 10 },
      },
    },
  ),
  schema: z.object({
    query: z.string().max(120).optional(),
    category: z.enum(["DOMESTIC", "OUTBOUND"]).optional(),
    fromDate: z.iso.datetime().optional(),
    toDate: z.iso.datetime().optional(),
    limit: z.number().int().min(1).max(10).optional(),
  }),
  execute: (args, ctx) =>
    ctx.catalog.searchDepartures({
      query: args.query,
      category: args.category,
      fromDate: args.fromDate,
      toDate: args.toDate,
      limit: args.limit ?? 5,
    }),
};

export const getDepartureDetailTool: AgentTool<{ departureId: string }> = {
  name: "getDepartureDetail",
  description:
    "Xem chi tiết một lịch khởi hành theo departureId (giá, ngày, ghế trống từ DB).",
  definition: definition(
    "getDepartureDetail",
    "Xem chi tiết một lịch khởi hành theo departureId.",
    {
      type: "object",
      required: ["departureId"],
      properties: { departureId: { type: "string" } },
    },
  ),
  schema: z.object({ departureId: z.string().min(1).max(80) }),
  execute: async (args, ctx) => {
    const departure = await ctx.catalog.getDeparture(args.departureId);
    return departure ?? { error: "departure_not_found" };
  },
};

export const searchPoliciesTool: AgentTool<{ query: string; limit?: number }> = {
  name: "searchPolicies",
  description:
    "Tra cứu chính sách/FAQ đã duyệt (hủy tour, đặt cọc, trẻ em…) bằng tìm kiếm tiếng Việt không cần dấu.",
  definition: definition(
    "searchPolicies",
    "Tra cứu chính sách/FAQ đã duyệt bằng tìm kiếm tiếng Việt.",
    {
      type: "object",
      required: ["query"],
      properties: {
        query: { type: "string" },
        limit: { type: "integer", minimum: 1, maximum: 10 },
      },
    },
  ),
  schema: z.object({
    query: z.string().trim().min(1).max(300),
    limit: z.number().int().min(1).max(10).optional(),
  }),
  execute: (args, ctx) => ctx.policies.search(args.query, { limit: args.limit ?? 3 }),
};

export const createSeatHoldTool: AgentTool<{
  departureId: string;
  adults: number;
  children?: number;
  leadName: string;
  leadPhone: string;
  leadEmail?: string;
}> = {
  name: "createSeatHold",
  description:
    "Giữ chỗ tại GIÁ NIÊM YẾT trong DB (đặt cọc 30%, giữ 24 giờ). Chỉ gọi sau khi khách xác nhận và đã đồng ý chia sẻ liên hệ.",
  definition: definition(
    "createSeatHold",
    "Giữ chỗ tại giá niêm yết trong DB (đặt cọc 30%, giữ 24 giờ).",
    {
      type: "object",
      required: ["departureId", "adults", "leadName", "leadPhone"],
      properties: {
        departureId: { type: "string" },
        adults: { type: "integer", minimum: 1 },
        children: { type: "integer", minimum: 0 },
        leadName: { type: "string" },
        leadPhone: { type: "string" },
        leadEmail: { type: "string" },
      },
    },
  ),
  schema: z.object({
    departureId: z.string().min(1).max(80),
    adults: z.number().int().min(1).max(50),
    children: z.number().int().min(0).max(50).optional(),
    leadName: z.string().trim().min(1).max(120),
    leadPhone: z.string().trim().min(8).max(20),
    leadEmail: z.string().email().max(200).optional(),
  }),
  execute: (args, ctx) =>
    ctx.holds.createHold({
      departureId: args.departureId,
      adults: args.adults,
      children: args.children ?? 0,
      lead: {
        name: args.leadName,
        phone: args.leadPhone,
        email: args.leadEmail,
      },
    }),
};

export const requestHumanApprovalTool: AgentTool<{
  reason: "DISCOUNT" | "CANCEL" | "MODIFY" | "COMPLAINT" | "LOW_CONFIDENCE";
  summary: string;
}> = {
  name: "requestHumanApproval",
  description:
    "Chuyển cho nhân viên duyệt khi khách xin giảm giá/hủy/sửa tour/khiếu nại hoặc độ tin cậy thấp. Không tự quyết các việc này.",
  definition: definition(
    "requestHumanApproval",
    "Chuyển nhân viên duyệt khi xin giảm giá/hủy/sửa/khiếu nại hoặc độ tin cậy thấp.",
    {
      type: "object",
      required: ["reason", "summary"],
      properties: {
        reason: {
          type: "string",
          enum: ["DISCOUNT", "CANCEL", "MODIFY", "COMPLAINT", "LOW_CONFIDENCE"],
        },
        summary: { type: "string" },
      },
    },
  ),
  schema: z.object({
    reason: z.enum(["DISCOUNT", "CANCEL", "MODIFY", "COMPLAINT", "LOW_CONFIDENCE"]),
    summary: z.string().trim().min(1).max(1000),
  }),
  execute: (args, ctx) => ctx.approvals.request(args),
};

/** The complete allowlist — order is stable for prompt construction. */
export const AGENT_TOOLS: AgentTool<never>[] = [
  searchToursTool,
  getDepartureDetailTool,
  searchPoliciesTool,
  createSeatHoldTool,
  requestHumanApprovalTool,
] as unknown as AgentTool<never>[];
