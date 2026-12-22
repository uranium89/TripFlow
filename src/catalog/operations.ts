import type { Tour, TourDeparture } from "wasp/entities";
import { HttpError } from "wasp/server";
import type {
  ArchiveTour,
  CreateDeparture,
  CreateTour,
  GetTourDepartures,
  GetTours,
  UpdateDeparture,
  UpdateTour,
} from "wasp/server/operations";
import { recordAuditEvent } from "../audit/audit";
import { requireAuthenticatedUser, requireRole } from "../auth/guards";
import {
  capacityError,
  departureInputSchema,
  firstErrorMessage,
  tourInputSchema,
  type DepartureInputRaw,
  type TourInputRaw,
} from "./validation";

export type TourWithDepartures = Tour & { departures: TourDeparture[] };
export type CreateTourArgs = TourInputRaw;
export type UpdateTourArgs = Partial<TourInputRaw> & { id: string };
export type CreateDepartureArgs = DepartureInputRaw & { tourId: string };
export type UpdateDepartureArgs = DepartureInputRaw & { id: string };

// Catalog operations (#16). Reads: any authenticated active user (SALES_*
// read-only). Mutations: ADMIN only (403 otherwise), Zod-validated, and every
// mutation writes an AuditLog row via recordAuditEvent.

export const getTours: GetTours<void, TourWithDepartures[]> = async (
  _args,
  context,
) => {
  requireAuthenticatedUser(context);
  return context.entities.Tour.findMany({
    orderBy: { code: "asc" },
    include: { departures: { orderBy: { departureDate: "asc" } } },
  });
};

export const getTourDepartures: GetTourDepartures<
  { tourId: string },
  TourDeparture[]
> = async ({ tourId }, context) => {
  requireAuthenticatedUser(context);
  return context.entities.TourDeparture.findMany({
    where: { tourId },
    orderBy: { departureDate: "asc" },
  });
};

export const createTour: CreateTour<CreateTourArgs, Tour> = async (
  args,
  context,
) => {
  const actor = requireRole(context, ["ADMIN"]);
  const parsed = tourInputSchema.safeParse(args);
  if (!parsed.success) {
    throw new HttpError(400, firstErrorMessage(parsed.error));
  }
  const input = parsed.data;
  const tour = await context.entities.Tour.create({
    data: {
      code: input.code,
      title: input.title,
      slug: input.slug,
      category: input.category,
      summary: input.summary ?? null,
      durationDays: input.durationDays,
      depositPercent: input.depositPercent,
      holdTtlHours: input.holdTtlHours,
      reminderDaysJson: input.reminderDays,
    },
  });
  await recordAuditEvent(context.entities, {
    actorId: actor.id,
    actorRole: actor.role,
    action: "tour.create",
    entityType: "Tour",
    entityId: tour.id,
    after: { code: tour.code, depositPercent: tour.depositPercent },
  });
  return tour;
};

export const updateTour: UpdateTour<UpdateTourArgs, Tour> = async (
  args,
  context,
) => {
  const actor = requireRole(context, ["ADMIN"]);
  const { id, ...patch } = args;
  const parsed = tourInputSchema.partial().safeParse(patch);
  if (!parsed.success) {
    throw new HttpError(400, firstErrorMessage(parsed.error));
  }
  const before = await context.entities.Tour.findUnique({ where: { id } });
  if (!before) throw new HttpError(404);
  const input = parsed.data;
  const tour = await context.entities.Tour.update({
    where: { id },
    data: {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.summary !== undefined ? { summary: input.summary } : {}),
      ...(input.durationDays !== undefined
        ? { durationDays: input.durationDays }
        : {}),
      ...(input.depositPercent !== undefined
        ? { depositPercent: input.depositPercent }
        : {}),
      ...(input.holdTtlHours !== undefined
        ? { holdTtlHours: input.holdTtlHours }
        : {}),
      ...(input.reminderDays !== undefined
        ? { reminderDaysJson: input.reminderDays }
        : {}),
    },
  });
  await recordAuditEvent(context.entities, {
    actorId: actor.id,
    actorRole: actor.role,
    action: "tour.update",
    entityType: "Tour",
    entityId: tour.id,
    before: { depositPercent: before.depositPercent, holdTtlHours: before.holdTtlHours },
    after: { depositPercent: tour.depositPercent, holdTtlHours: tour.holdTtlHours },
  });
  return tour;
};

export const archiveTour: ArchiveTour<{ id: string }, Tour> = async (
  { id },
  context,
) => {
  const actor = requireRole(context, ["ADMIN"]);
  const before = await context.entities.Tour.findUnique({ where: { id } });
  if (!before) throw new HttpError(404);
  const tour = await context.entities.Tour.update({
    where: { id },
    data: { status: "ARCHIVED" },
  });
  await recordAuditEvent(context.entities, {
    actorId: actor.id,
    actorRole: actor.role,
    action: "tour.archive",
    entityType: "Tour",
    entityId: tour.id,
    before: { status: before.status },
    after: { status: tour.status },
  });
  return tour;
};

export const createDeparture: CreateDeparture<
  CreateDepartureArgs,
  TourDeparture
> = async (args, context) => {
  const actor = requireRole(context, ["ADMIN"]);
  const { tourId, ...rest } = args;
  const parsed = departureInputSchema.safeParse(rest);
  if (!parsed.success) {
    throw new HttpError(400, firstErrorMessage(parsed.error));
  }
  const tour = await context.entities.Tour.findUnique({
    where: { id: tourId },
  });
  if (!tour) throw new HttpError(404);
  const departure = await context.entities.TourDeparture.create({
    data: { tourId, ...parsed.data },
  });
  await recordAuditEvent(context.entities, {
    actorId: actor.id,
    actorRole: actor.role,
    action: "departure.create",
    entityType: "TourDeparture",
    entityId: departure.id,
    after: {
      tourCode: tour.code,
      adultPriceVnd: departure.adultPriceVnd,
      capacity: departure.capacity,
    },
  });
  return departure;
};

export const updateDeparture: UpdateDeparture<
  UpdateDepartureArgs,
  TourDeparture
> = async (args, context) => {
  const actor = requireRole(context, ["ADMIN"]);
  const { id, ...rest } = args;
  const parsed = departureInputSchema.safeParse(rest);
  if (!parsed.success) {
    throw new HttpError(400, firstErrorMessage(parsed.error));
  }
  const before = await context.entities.TourDeparture.findUnique({
    where: { id },
  });
  if (!before) throw new HttpError(404);
  const capacityViolation = capacityError(
    parsed.data.capacity,
    before.seatsHeld,
    before.seatsBooked,
  );
  if (capacityViolation) {
    throw new HttpError(400, capacityViolation);
  }
  const departure = await context.entities.TourDeparture.update({
    where: { id },
    data: parsed.data,
  });
  await recordAuditEvent(context.entities, {
    actorId: actor.id,
    actorRole: actor.role,
    action: "departure.update",
    entityType: "TourDeparture",
    entityId: departure.id,
    before: { capacity: before.capacity, adultPriceVnd: before.adultPriceVnd },
    after: {
      capacity: departure.capacity,
      adultPriceVnd: departure.adultPriceVnd,
    },
  });
  return departure;
};
