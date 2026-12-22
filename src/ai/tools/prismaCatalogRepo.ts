import { prisma } from "wasp/server";
import type { CatalogReadRepo, DepartureSummary } from "./types";

// Prisma-backed read repo for agent tools (#20). Server-only (wasp/server).
// seatsAvailable is computed from DB counters — the model never sees raw
// capacity math inputs beyond the derived availability.

export const prismaCatalogRepo: CatalogReadRepo = {
  async searchDepartures(filter) {
    const rows = await prisma.tourDeparture.findMany({
      where: {
        status: "SCHEDULED",
        ...(filter.fromDate
          ? { departureDate: { gte: new Date(filter.fromDate) } }
          : {}),
        ...(filter.toDate
          ? { departureDate: { lte: new Date(filter.toDate) } }
          : {}),
        tour: {
          status: "ACTIVE",
          ...(filter.category ? { category: filter.category } : {}),
          ...(filter.query
            ? {
                OR: [
                  { title: { contains: filter.query, mode: "insensitive" } },
                  { summary: { contains: filter.query, mode: "insensitive" } },
                  { code: { contains: filter.query, mode: "insensitive" } },
                ],
              }
            : {}),
        },
      },
      include: { tour: true },
      orderBy: { departureDate: "asc" },
      take: filter.limit,
    });
    return rows.map(toSummary);
  },

  async getDeparture(departureId) {
    const row = await prisma.tourDeparture.findUnique({
      where: { id: departureId },
      include: { tour: true },
    });
    return row ? toSummary(row) : null;
  },
};

function toSummary(row: {
  id: string;
  departureDate: Date;
  returnDate: Date;
  adultPriceVnd: number;
  childPriceVnd: number;
  capacity: number;
  seatsHeld: number;
  seatsBooked: number;
  tour: { code: string; title: string; category: string };
}): DepartureSummary {
  return {
    departureId: row.id,
    tourCode: row.tour.code,
    title: row.tour.title,
    category: row.tour.category as "DOMESTIC" | "OUTBOUND",
    departureDate: row.departureDate.toISOString(),
    returnDate: row.returnDate.toISOString(),
    adultPriceVnd: row.adultPriceVnd,
    childPriceVnd: row.childPriceVnd,
    seatsAvailable: Math.max(
      0,
      row.capacity - row.seatsHeld - row.seatsBooked,
    ),
  };
}
